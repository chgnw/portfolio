import { createHash } from "node:crypto";
import { query, queryAll, writeBatch, type Row, type SqlValue, type Statement } from "@/lib/db/client";
import { newId } from "@/lib/ids";
import type { MediaItem, PortfolioDocument } from "./schema";

/**
 * Data access for portfolio content. Pure DB logic (no Next.js APIs) so the
 * CLI seed script can reuse it; cached wrappers live in ./queries.ts.
 */

// -----------------------------------------------------------------------------
// helpers
// -----------------------------------------------------------------------------
const nowIso = () => new Date().toISOString();
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
/** Columns are NOT NULL: "nothing" is stored as '' and read back as null. */
const strOrNull = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));
const bool = (v: unknown) => Number(v) === 1;
const b = (v: boolean) => (v ? 1 : 0);

const select = query;

/** Stable JSON (sorted keys) so equal content always hashes the same. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${canonical(obj[k])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export function hashDocument(doc: PortfolioDocument): string {
  return createHash("sha256").update(canonical(doc)).digest("hex");
}

export function mediaUrlFor(row: { id: string; externalUrl: string | null }): string {
  return row.externalUrl ?? `/media/${row.id}`;
}

// -----------------------------------------------------------------------------
// load (tables -> document)
// -----------------------------------------------------------------------------
const LIVE = "bIsDeleted = 0";

/** JSON id lists: MySQL returns JSON columns parsed, MariaDB returns them as text. */
function idList(v: unknown): string[] {
  const parsed = typeof v === "string" ? JSON.parse(v || "[]") : v;
  return Array.isArray(parsed) ? parsed.map(String) : [];
}

export async function loadDocument(): Promise<PortfolioDocument> {
  const [profileRows, orgRows, techRows, expRows, eduRows, projRows, detailRows, socialRows, mediaRows] =
    await queryAll([
      `SELECT * FROM ms_profile ORDER BY dtmCreatedAt LIMIT 1`,
      `SELECT * FROM ms_organization WHERE ${LIVE} ORDER BY szName`,
      `SELECT * FROM ms_technology WHERE ${LIVE} ORDER BY LOWER(szName), szName`,
      `SELECT * FROM tr_experience WHERE ${LIVE} ORDER BY iSortOrder`,
      `SELECT * FROM tr_education WHERE ${LIVE} ORDER BY iSortOrder`,
      `SELECT * FROM tr_project WHERE ${LIVE} ORDER BY iSortOrder`,
      `SELECT * FROM tr_project_detail WHERE ${LIVE} ORDER BY iSortOrder`,
      `SELECT * FROM tr_social_link WHERE ${LIVE} ORDER BY iSortOrder`,
      `SELECT szMediaId, szFileName, szMimeType, szExternalUrl FROM ms_media WHERE bIsDeleted = 0 ORDER BY dtmCreatedAt DESC`,
    ]);

  const p = profileRows[0];

  const details = new Map<string, PortfolioDocument["projects"][number]["details"]>();
  for (const r of detailRows) {
    const list = details.get(str(r.szProjectId)) ?? [];
    list.push({ id: str(r.szProjectDetailId), heading: str(r.szHeading), body: str(r.szBody) });
    details.set(str(r.szProjectId), list);
  }

  const period = (r: Row) => ({
    startDate: str(r.szStartDate), endDate: str(r.szEndDate), isCurrent: bool(r.bIsCurrent), periodNote: str(r.szPeriodNote),
  });

  return {
    profile: {
      id: p ? str(p.szProfileId) : "PRF-MAIN",
      fullName: str(p?.szFullName),
      jobTitle: str(p?.szJobTitle),
      shortBio: str(p?.szShortBio),
      aboutDescription: str(p?.szAboutDescription),
      cvMediaId: strOrNull(p?.szCvMediaId),
      cvFileName: str(p?.szCvFileName),
    },
    organizations: orgRows.map((r) => ({
      id: str(r.szOrganizationId), isActive: bool(r.bIsActive), name: str(r.szName),
      websiteUrl: str(r.szWebsiteUrl), logoMediaId: strOrNull(r.szLogoMediaId),
    })),
    technologies: techRows.map((r) => ({
      id: str(r.szTechnologyId), isActive: bool(r.bIsActive), name: str(r.szName),
      iconKey: strOrNull(r.szIconKey), iconMediaId: strOrNull(r.szIconMediaId),
      skillOrder: bool(r.bIsSkill) ? Number(r.iSkillOrder) : null,
      certificateMediaId: strOrNull(r.szCertificateMediaId),
    })),
    experiences: expRows.map((r) => ({
      id: str(r.szExperienceId), isActive: bool(r.bIsActive), organizationId: str(r.szOrganizationId),
      employmentType: str(r.szEmploymentType), roleTitle: str(r.szRoleTitle), description: str(r.szDescription),
      ...period(r),
    })),
    educations: eduRows.map((r) => ({
      id: str(r.szEducationId), isActive: bool(r.bIsActive), organizationId: str(r.szOrganizationId), degree: str(r.szDegree),
      ...period(r), gpa: str(r.szGpa),
    })),
    projects: projRows.map((r) => ({
      id: str(r.szProjectId), isActive: bool(r.bIsActive), title: str(r.szTitle), summary: str(r.szSummary),
      imageMediaIds: idList(r.jsImageMediaIds), technologyIds: idList(r.jsTechnologyIds),
      githubUrl: str(r.szGithubUrl), liveUrl: str(r.szLiveUrl),
      details: details.get(str(r.szProjectId)) ?? [],
    })),
    socialLinks: socialRows.map((r) => ({
      id: str(r.szSocialLinkId), isActive: bool(r.bIsActive), displayName: str(r.szDisplayName), url: str(r.szUrl),
      iconKey: strOrNull(r.szIconKey), iconMediaId: strOrNull(r.szIconMediaId),
    })),
    media: mediaRows.map(rowToMedia),
  };
}

function rowToMedia(r: Row): MediaItem {
  const id = str(r.szMediaId);
  return { id, url: mediaUrlFor({ id, externalUrl: strOrNull(r.szExternalUrl) }), fileName: str(r.szFileName), mimeType: str(r.szMimeType) };
}

// -----------------------------------------------------------------------------
// save (document -> tables)
// -----------------------------------------------------------------------------
interface TableRow {
  id: string;
  /** Ignored for tables without a bIsActive column. */
  isActive?: boolean;
  values: Record<string, SqlValue>;
}

interface TableSync {
  table: string;
  pk: string;
  columns: string[];
  rows: TableRow[];
  /** The table has bIsActive (an on/off switch in the dashboard). */
  hasActive: boolean;
  /** The table has bIsDeleted: live rows missing from the document are soft-deleted. */
  hasDeleted: boolean;
}

/**
 * Builds statements that make `table` match `rows`:
 *   - soft-delete (bIsDeleted = 1) rows that disappeared (tables that have it),
 *   - upsert the rest in one multi-row statement; audit columns only change
 *     when a value really changed.
 */
async function syncStatements(spec: TableSync, actor: string, now: string): Promise<Statement[]> {
  const out: Statement[] = [];
  if (spec.hasDeleted) {
    const keep = new Set(spec.rows.map((r) => r.id));
    const existing = await select(`SELECT ${spec.pk} AS id FROM ${spec.table} WHERE bIsDeleted = 0`);
    const gone = existing.map((r) => str(r.id)).filter((id) => !keep.has(id));
    if (gone.length) {
      out.push({
        sql: `UPDATE ${spec.table} SET bIsDeleted = 1, dtmLastUpdatedAt = ?, szUpdatedBy = ? WHERE ${spec.pk} IN (${gone.map(() => "?").join(", ")})`,
        args: [now, actor, ...gone],
      });
    }
  }
  if (spec.rows.length === 0) return out;

  const flags = [...(spec.hasActive ? ["bIsActive"] : []), ...(spec.hasDeleted ? ["bIsDeleted"] : [])];
  const cols = [spec.pk, ...spec.columns, ...flags, "dtmCreatedAt", "szCreatedBy", "dtmLastUpdatedAt", "szUpdatedBy"];
  const tracked = [...spec.columns, ...(spec.hasActive ? ["bIsActive"] : [])];
  // MySQL applies the assignments left to right and later ones see earlier
  // results, so the audit columns are decided first, while the tracked columns
  // still hold their stored values. `<=>` is the NULL-safe comparison.
  const changed = `(${[...(spec.hasDeleted ? ["bIsDeleted <> 0"] : []), ...tracked.map((c) => `NOT (${c} <=> VALUES(${c}))`)].join(" OR ")})`;
  const placeholders = `(${cols.map(() => "?").join(", ")})`;
  out.push({
    sql:
      `INSERT INTO ${spec.table} (${cols.join(", ")}) VALUES ${spec.rows.map(() => placeholders).join(", ")} ` +
      `ON DUPLICATE KEY UPDATE ` +
      `dtmLastUpdatedAt = IF(${changed}, VALUES(dtmLastUpdatedAt), dtmLastUpdatedAt), ` +
      `szUpdatedBy = IF(${changed}, VALUES(szUpdatedBy), szUpdatedBy), ` +
      [...tracked.map((c) => `${c} = VALUES(${c})`), ...(spec.hasDeleted ? ["bIsDeleted = 0"] : [])].join(", "),
    args: spec.rows.flatMap((row) => [
      row.id,
      // NOT NULL columns: a missing value is stored as ''.
      ...spec.columns.map((c) => row.values[c] ?? ""),
      ...(spec.hasActive ? [b(row.isActive ?? true)] : []),
      ...(spec.hasDeleted ? [0] : []),
      now, actor, now, actor,
    ]),
  });
  return out;
}

export async function saveDocument(doc: PortfolioDocument, actor: string): Promise<void> {
  const now = nowIso();
  const sorted = <T>(list: T[]) => list.map((item, i) => ({ item, i }));

  const details: TableRow[] = doc.projects.flatMap((p) =>
    p.details.map((d, i) => ({ id: d.id, values: { szProjectId: p.id, iSortOrder: i, szHeading: d.heading, szBody: d.body } })),
  );

  const specs: TableSync[] = [
    {
      table: "ms_profile", pk: "szProfileId", hasActive: false, hasDeleted: false,
      columns: ["szFullName", "szJobTitle", "szShortBio", "szAboutDescription", "szCvMediaId", "szCvFileName"],
      rows: [{
        id: doc.profile.id,
        values: {
          szFullName: doc.profile.fullName, szJobTitle: doc.profile.jobTitle, szShortBio: doc.profile.shortBio,
          szAboutDescription: doc.profile.aboutDescription, szCvMediaId: doc.profile.cvMediaId, szCvFileName: doc.profile.cvFileName,
        },
      }],
    },
    {
      table: "ms_organization", pk: "szOrganizationId", hasActive: true, hasDeleted: true,
      columns: ["szName", "szWebsiteUrl", "szLogoMediaId"],
      rows: doc.organizations.map((o) => ({ id: o.id, isActive: o.isActive, values: { szName: o.name, szWebsiteUrl: o.websiteUrl, szLogoMediaId: o.logoMediaId } })),
    },
    {
      table: "ms_technology", pk: "szTechnologyId", hasActive: true, hasDeleted: true,
      columns: ["szName", "szIconKey", "szIconMediaId", "bIsSkill", "iSkillOrder", "szCertificateMediaId"],
      rows: doc.technologies.map((t) => ({
        id: t.id, isActive: t.isActive,
        values: {
          szName: t.name, szIconKey: t.iconKey, szIconMediaId: t.iconMediaId,
          bIsSkill: b(t.skillOrder !== null), iSkillOrder: t.skillOrder ?? 0, szCertificateMediaId: t.certificateMediaId,
        },
      })),
    },
    {
      table: "tr_experience", pk: "szExperienceId", hasActive: true, hasDeleted: true,
      columns: ["szOrganizationId", "szEmploymentType", "szRoleTitle", "szStartDate", "szEndDate", "bIsCurrent", "szPeriodNote", "szDescription", "iSortOrder"],
      rows: sorted(doc.experiences).map(({ item: e, i }) => ({
        id: e.id, isActive: e.isActive,
        values: {
          szOrganizationId: e.organizationId, szEmploymentType: e.employmentType, szRoleTitle: e.roleTitle,
          szStartDate: e.startDate, szEndDate: e.endDate, bIsCurrent: b(e.isCurrent), szPeriodNote: e.periodNote,
          szDescription: e.description, iSortOrder: i,
        },
      })),
    },
    {
      table: "tr_education", pk: "szEducationId", hasActive: true, hasDeleted: true,
      columns: ["szOrganizationId", "szDegree", "szGpa", "szStartDate", "szEndDate", "bIsCurrent", "szPeriodNote", "iSortOrder"],
      rows: sorted(doc.educations).map(({ item: e, i }) => ({
        id: e.id, isActive: e.isActive,
        values: {
          szOrganizationId: e.organizationId, szDegree: e.degree, szGpa: e.gpa, szStartDate: e.startDate, szEndDate: e.endDate,
          bIsCurrent: b(e.isCurrent), szPeriodNote: e.periodNote, iSortOrder: i,
        },
      })),
    },
    {
      table: "tr_project", pk: "szProjectId", hasActive: true, hasDeleted: true,
      columns: ["szTitle", "szSummary", "jsImageMediaIds", "jsTechnologyIds", "szGithubUrl", "szLiveUrl", "iSortOrder"],
      rows: sorted(doc.projects).map(({ item: p, i }) => ({
        id: p.id, isActive: p.isActive,
        values: {
          szTitle: p.title, szSummary: p.summary, jsImageMediaIds: JSON.stringify(p.imageMediaIds), jsTechnologyIds: JSON.stringify(p.technologyIds),
          szGithubUrl: p.githubUrl, szLiveUrl: p.liveUrl, iSortOrder: i,
        },
      })),
    },
    {
      table: "tr_project_detail", pk: "szProjectDetailId", hasActive: false, hasDeleted: true,
      columns: ["szProjectId", "iSortOrder", "szHeading", "szBody"], rows: details,
    },
    {
      table: "tr_social_link", pk: "szSocialLinkId", hasActive: true, hasDeleted: true,
      columns: ["szDisplayName", "szUrl", "szIconKey", "szIconMediaId", "iSortOrder"],
      rows: sorted(doc.socialLinks).map(({ item: s, i }) => ({
        id: s.id, isActive: s.isActive,
        values: { szDisplayName: s.displayName, szUrl: s.url, szIconKey: s.iconKey, szIconMediaId: s.iconMediaId, iSortOrder: i },
      })),
    },
  ];

  // Reads run concurrently; the writes keep the order above (parents before children).
  const statements = (await Promise.all(specs.map((spec) => syncStatements(spec, actor, now)))).flat();
  await writeBatch(statements);
}

// -----------------------------------------------------------------------------
// publish
// -----------------------------------------------------------------------------
export interface PublishRecord {
  id: string;
  hash: string;
  note: string;
  publishedAt: string;
  publishedBy: string;
}

export async function publishDocument(doc: PortfolioDocument, actor: string, note = ""): Promise<PublishRecord> {
  const record: PublishRecord = { id: newId("publish"), hash: hashDocument(doc), note, publishedAt: nowIso(), publishedBy: actor };
  await writeBatch([{
    sql: `INSERT INTO tr_publish_history (szPublishId, szContentHash, szSnapshotJson, szNote, dtmCreatedAt, szCreatedBy)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [record.id, record.hash, JSON.stringify(doc), note, record.publishedAt, actor],
  }]);
  return record;
}

const toPublishRecord = (r: Row): PublishRecord => ({
  id: str(r.szPublishId), hash: str(r.szContentHash), note: str(r.szNote), publishedAt: str(r.dtmCreatedAt), publishedBy: str(r.szCreatedBy),
});

/** Snapshots are frozen as published: fill in fields that were added to the document since. */
function parseSnapshot(json: unknown): PortfolioDocument {
  const doc = JSON.parse(str(json)) as PortfolioDocument;
  return { ...doc, educations: doc.educations.map((e) => ({ ...e, gpa: e.gpa ?? "" })) };
}

export async function getLatestPublish(): Promise<(PublishRecord & { doc: PortfolioDocument }) | null> {
  const [r] = await select(
    `SELECT * FROM tr_publish_history ORDER BY dtmCreatedAt DESC LIMIT 1`,
  );
  if (!r) return null;
  const doc = parseSnapshot(r.szSnapshotJson);
  // Hashed again so an older snapshot still compares equal to an unchanged draft.
  return { ...toPublishRecord(r), doc, hash: hashDocument(doc) };
}

export async function listPublishes(limit = 20): Promise<PublishRecord[]> {
  const rows = await select(
    `SELECT szPublishId, szContentHash, szNote, dtmCreatedAt, szCreatedBy FROM tr_publish_history
     ORDER BY dtmCreatedAt DESC LIMIT ${Math.max(1, Math.min(200, Math.trunc(limit)))}`,
  );
  return rows.map(toPublishRecord);
}

export async function getPublishSnapshot(id: string): Promise<PortfolioDocument | null> {
  const [r] = await select(`SELECT szSnapshotJson FROM tr_publish_history WHERE szPublishId = ?`, [id]);
  return r ? parseSnapshot(r.szSnapshotJson) : null;
}

// -----------------------------------------------------------------------------
// media
// -----------------------------------------------------------------------------
export async function insertMedia(
  input: { fileName: string; mimeType: string; content?: Uint8Array; externalUrl?: string },
  actor: string,
): Promise<MediaItem> {
  const checksum = input.content ? createHash("sha256").update(input.content).digest("hex") : null;
  if (checksum) {
    const [dup] = await select(
      `SELECT szMediaId, szFileName, szMimeType, szExternalUrl FROM ms_media WHERE szChecksum = ? AND bIsDeleted = 0 LIMIT 1`,
      [checksum],
    );
    if (dup) return rowToMedia(dup);
  }
  const id = newId("media");
  const now = nowIso();
  await writeBatch([{
    sql: `INSERT INTO ms_media (szMediaId, szFileName, szMimeType, iSizeBytes, szExternalUrl, binContent, szChecksum, bIsDeleted, dtmCreatedAt, szCreatedBy)
          VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    // An uploaded file has no URL (''); a URL-only file has no bytes (empty blob) and no checksum ('').
    args: [id, input.fileName, input.mimeType, input.content?.byteLength ?? 0, input.externalUrl ?? "", input.content ?? new Uint8Array(0), checksum ?? "", now, actor],
  }]);
  return { id, url: mediaUrlFor({ id, externalUrl: input.externalUrl ?? null }), fileName: input.fileName, mimeType: input.mimeType };
}

export async function getMediaContent(id: string): Promise<{ mimeType: string; fileName: string; content: Uint8Array } | null> {
  // Soft-deleted media is still served: older published snapshots may reference it.
  const [r] = await select(`SELECT szMimeType, szFileName, binContent FROM ms_media WHERE szMediaId = ? AND szExternalUrl = ''`, [id]);
  if (!r) return null;
  return { mimeType: str(r.szMimeType), fileName: str(r.szFileName), content: new Uint8Array(r.binContent as Buffer) };
}

export async function softDeleteMedia(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await writeBatch([{ sql: `UPDATE ms_media SET bIsDeleted = 1 WHERE szMediaId IN (${ids.map(() => "?").join(", ")})`, args: ids }]);
}

export { referencedMediaIds } from "./references";
