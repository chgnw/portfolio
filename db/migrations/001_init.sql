-- =============================================================================
-- 001_init.sql — Portfolio CMS schema (3NF) for MySQL 8 / MariaDB 10.4+
--
-- Naming convention
--   ms_*  master data   : reference entities other rows point to
--   tr_*  transaction   : portfolio entries / mappings / event logs that
--                         reference master data
--
-- Column prefixes (Hungarian notation)
--   sz  = string     b   = boolean (0/1)    i = integer
--   dtm = ISO-8601 UTC datetime string      bin = binary blob
--
-- Every table carries the standard audit columns:
--   bIsDeleted, bIsActive, dtmCreatedAt, szCreatedBy, dtmLastUpdatedAt, szUpdatedBy
-- All primary keys are strings named after the entity (szUserId, szProjectId…).
--
-- Notes for MySQL
--   * utf8mb4_bin: ids, hashes and text compare exactly (case-sensitive), so the
--     audit columns also change on case-only edits. E-mails are stored lowercase.
--   * Timestamps are ISO-8601 strings written by the application (they sort
--     correctly as text), so there are no server-side defaults or time zones.
--   * The migration runner executes this file one statement at a time, split on
--     ";" at the end of a line.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Security
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ms_user (
  szUserId          VARCHAR(48)  NOT NULL,
  szEmail           VARCHAR(320) NOT NULL,
  szPasswordHash    VARCHAR(100) NOT NULL,
  szDisplayName     VARCHAR(150) NOT NULL DEFAULT '',
  dtmLastLoginAt    VARCHAR(30)  NULL,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szUserId),
  UNIQUE KEY ux_ms_user_email (szEmail)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_user_session (
  szSessionId       VARCHAR(48)  NOT NULL,
  szUserId          VARCHAR(48)  NOT NULL,
  szTokenHash       CHAR(64)     NOT NULL,
  dtmExpiresAt      VARCHAR(30)  NOT NULL,
  dtmRevokedAt      VARCHAR(30)  NULL,
  szIpAddress       VARCHAR(100) NOT NULL DEFAULT '',
  szUserAgent       VARCHAR(300) NOT NULL DEFAULT '',
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szSessionId),
  UNIQUE KEY ux_tr_user_session_token (szTokenHash),
  KEY ix_tr_user_session_user (szUserId),
  CONSTRAINT fk_tr_user_session_user FOREIGN KEY (szUserId) REFERENCES ms_user (szUserId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_login_attempt (
  szLoginAttemptId  VARCHAR(48)  NOT NULL,
  szEmail           VARCHAR(320) NOT NULL,
  szIpAddress       VARCHAR(100) NOT NULL DEFAULT '',
  bIsSuccess        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szLoginAttemptId),
  KEY ix_tr_login_attempt_email (szEmail, dtmCreatedAt),
  KEY ix_tr_login_attempt_ip (szIpAddress, dtmCreatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- -----------------------------------------------------------------------------
-- Master data
-- -----------------------------------------------------------------------------

-- Media: either an uploaded binary (binContent) or an external/static URL.
CREATE TABLE IF NOT EXISTS ms_media (
  szMediaId         VARCHAR(48)  NOT NULL,
  szFileName        VARCHAR(300) NOT NULL DEFAULT '',
  szMimeType        VARCHAR(150) NOT NULL DEFAULT '',
  iSizeBytes        INT          NOT NULL DEFAULT 0,
  szExternalUrl     VARCHAR(2000) NULL,
  binContent        LONGBLOB     NULL,
  szChecksum        CHAR(64)     NULL,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szMediaId),
  KEY ix_ms_media_checksum (szChecksum),
  CONSTRAINT ck_ms_media_source CHECK (szExternalUrl IS NOT NULL OR binContent IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Owner profile (single row in practice).
CREATE TABLE IF NOT EXISTS ms_profile (
  szProfileId       VARCHAR(48)  NOT NULL,
  szFullName        VARCHAR(150) NOT NULL DEFAULT '',
  szJobTitle        VARCHAR(150) NOT NULL DEFAULT '',
  szShortBio        TEXT         NOT NULL,
  szAboutDescription TEXT         NOT NULL,
  szCvMediaId       VARCHAR(48)  NULL,
  szCvFileName      VARCHAR(200) NOT NULL DEFAULT '',
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szProfileId),
  CONSTRAINT fk_ms_profile_cv FOREIGN KEY (szCvMediaId) REFERENCES ms_media (szMediaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Fixed page sections (layout is fixed by design; only labels/visibility change).
CREATE TABLE IF NOT EXISTS ms_section (
  szSectionId       VARCHAR(48)  NOT NULL,
  szSectionKey      VARCHAR(30)  NOT NULL,
  szNavLabel        VARCHAR(60) NOT NULL DEFAULT '',
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szSectionId),
  UNIQUE KEY ux_ms_section_key (szSectionKey)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Headings, taglines, button labels… one row per (section, text key).
CREATE TABLE IF NOT EXISTS ms_site_text (
  szSiteTextId      VARCHAR(48)  NOT NULL,
  szSectionId       VARCHAR(48)  NOT NULL,
  szTextKey         VARCHAR(60)  NOT NULL,
  szValue           TEXT         NOT NULL,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szSiteTextId),
  UNIQUE KEY ux_ms_site_text_key (szSectionId, szTextKey),
  CONSTRAINT fk_ms_site_text_section FOREIGN KEY (szSectionId) REFERENCES ms_section (szSectionId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Companies, universities, schools… shared by experience & education.
CREATE TABLE IF NOT EXISTS ms_organization (
  szOrganizationId  VARCHAR(48)  NOT NULL,
  szName            VARCHAR(200) NOT NULL DEFAULT '',
  szWebsiteUrl      VARCHAR(2000) NOT NULL DEFAULT '',
  szLogoMediaId     VARCHAR(48)  NULL,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szOrganizationId),
  CONSTRAINT fk_ms_organization_logo FOREIGN KEY (szLogoMediaId) REFERENCES ms_media (szMediaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS ms_employment_type (
  szEmploymentTypeId VARCHAR(48)  NOT NULL,
  szName            VARCHAR(100) NOT NULL DEFAULT '',
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szEmploymentTypeId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Technologies are shared by project tech tags and the skills section.
CREATE TABLE IF NOT EXISTS ms_technology (
  szTechnologyId    VARCHAR(48)  NOT NULL,
  szName            VARCHAR(100) NOT NULL DEFAULT '',
  szIconKey         VARCHAR(100) NULL,
  szIconMediaId     VARCHAR(48)  NULL,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szTechnologyId),
  CONSTRAINT fk_ms_technology_icon FOREIGN KEY (szIconMediaId) REFERENCES ms_media (szMediaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- -----------------------------------------------------------------------------
-- Transaction data (portfolio entries)
-- -----------------------------------------------------------------------------

-- Dates are 'YYYY' or 'YYYY-MM'.
CREATE TABLE IF NOT EXISTS tr_experience (
  szExperienceId    VARCHAR(48)  NOT NULL,
  szOrganizationId  VARCHAR(48)  NOT NULL,
  szEmploymentTypeId VARCHAR(48)  NULL,
  szRoleTitle       VARCHAR(200) NOT NULL DEFAULT '',
  szStartDate       VARCHAR(7)   NOT NULL DEFAULT '',
  szEndDate         VARCHAR(7)   NOT NULL DEFAULT '',
  bIsCurrent        TINYINT(1)   NOT NULL DEFAULT 0,
  szPeriodNote      VARCHAR(200) NOT NULL DEFAULT '',
  szDescription     TEXT         NOT NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szExperienceId),
  CONSTRAINT fk_tr_experience_org FOREIGN KEY (szOrganizationId) REFERENCES ms_organization (szOrganizationId),
  CONSTRAINT fk_tr_experience_emp FOREIGN KEY (szEmploymentTypeId) REFERENCES ms_employment_type (szEmploymentTypeId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_education (
  szEducationId     VARCHAR(48)  NOT NULL,
  szOrganizationId  VARCHAR(48)  NOT NULL,
  szDegree          VARCHAR(200) NOT NULL DEFAULT '',
  szStartDate       VARCHAR(7)   NOT NULL DEFAULT '',
  szEndDate         VARCHAR(7)   NOT NULL DEFAULT '',
  bIsCurrent        TINYINT(1)   NOT NULL DEFAULT 0,
  szPeriodNote      VARCHAR(200) NOT NULL DEFAULT '',
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szEducationId),
  CONSTRAINT fk_tr_education_org FOREIGN KEY (szOrganizationId) REFERENCES ms_organization (szOrganizationId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_project (
  szProjectId       VARCHAR(48)  NOT NULL,
  szTitle           VARCHAR(200) NOT NULL DEFAULT '',
  szSummary         TEXT         NOT NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szProjectId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_project_image (
  szProjectImageId  VARCHAR(48)  NOT NULL,
  szProjectId       VARCHAR(48)  NOT NULL,
  szMediaId         VARCHAR(48)  NOT NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szProjectImageId),
  KEY ix_tr_project_image_project (szProjectId),
  CONSTRAINT fk_tr_project_image_project FOREIGN KEY (szProjectId) REFERENCES tr_project (szProjectId),
  CONSTRAINT fk_tr_project_image_media FOREIGN KEY (szMediaId) REFERENCES ms_media (szMediaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Many-to-many: project <-> technology
CREATE TABLE IF NOT EXISTS tr_project_technology (
  szProjectTechnologyId VARCHAR(48)  NOT NULL,
  szProjectId       VARCHAR(48)  NOT NULL,
  szTechnologyId    VARCHAR(48)  NOT NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szProjectTechnologyId),
  KEY ix_tr_project_technology_project (szProjectId),
  CONSTRAINT fk_tr_project_technology_project FOREIGN KEY (szProjectId) REFERENCES tr_project (szProjectId),
  CONSTRAINT fk_tr_project_technology_tech FOREIGN KEY (szTechnologyId) REFERENCES ms_technology (szTechnologyId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_project_link (
  szProjectLinkId   VARCHAR(48)  NOT NULL,
  szProjectId       VARCHAR(48)  NOT NULL,
  szLabel           VARCHAR(100) NOT NULL DEFAULT '',
  szUrl             VARCHAR(2000) NOT NULL DEFAULT '',
  szIconKey         VARCHAR(100) NULL,
  szIconMediaId     VARCHAR(48)  NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szProjectLinkId),
  KEY ix_tr_project_link_project (szProjectId),
  CONSTRAINT fk_tr_project_link_project FOREIGN KEY (szProjectId) REFERENCES tr_project (szProjectId),
  CONSTRAINT fk_tr_project_link_icon FOREIGN KEY (szIconMediaId) REFERENCES ms_media (szMediaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Detail sections shown on the back of a project card (Background, Process…)
CREATE TABLE IF NOT EXISTS tr_project_detail (
  szProjectDetailId VARCHAR(48)  NOT NULL,
  szProjectId       VARCHAR(48)  NOT NULL,
  szHeading         VARCHAR(150) NOT NULL DEFAULT '',
  szBody            TEXT         NOT NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szProjectDetailId),
  KEY ix_tr_project_detail_project (szProjectId),
  CONSTRAINT fk_tr_project_detail_project FOREIGN KEY (szProjectId) REFERENCES tr_project (szProjectId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_skill (
  szSkillId         VARCHAR(48)  NOT NULL,
  szTechnologyId    VARCHAR(48)  NOT NULL,
  szCertificateMediaId VARCHAR(48)  NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szSkillId),
  CONSTRAINT fk_tr_skill_tech FOREIGN KEY (szTechnologyId) REFERENCES ms_technology (szTechnologyId),
  CONSTRAINT fk_tr_skill_cert FOREIGN KEY (szCertificateMediaId) REFERENCES ms_media (szMediaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Icon + display name, optionally wrapped in a link.
CREATE TABLE IF NOT EXISTS tr_social_link (
  szSocialLinkId    VARCHAR(48)  NOT NULL,
  szDisplayName     VARCHAR(150) NOT NULL DEFAULT '',
  szUrl             VARCHAR(2000) NOT NULL DEFAULT '',
  szIconKey         VARCHAR(100) NULL,
  szIconMediaId     VARCHAR(48)  NULL,
  iSortOrder        INT          NOT NULL DEFAULT 0,
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szSocialLinkId),
  CONSTRAINT fk_tr_social_link_icon FOREIGN KEY (szIconMediaId) REFERENCES ms_media (szMediaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Each publish freezes an immutable snapshot of the content. Production only
-- ever reads the latest row here, so draft edits never leak to the live site.
-- (The JSON is a point-in-time release record, like an invoice line that
-- copies the price at sale time; the editable source of truth stays in the
-- normalized tables above.)
CREATE TABLE IF NOT EXISTS tr_publish_history (
  szPublishId       VARCHAR(48)  NOT NULL,
  szContentHash     CHAR(64)     NOT NULL,
  szSnapshotJson    LONGTEXT     NOT NULL,
  szNote            VARCHAR(300) NOT NULL DEFAULT '',
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szPublishId),
  KEY ix_tr_publish_history_created (dtmCreatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
