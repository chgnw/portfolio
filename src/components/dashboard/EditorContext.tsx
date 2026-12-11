"use client";

import { createContext, useContext } from "react";
import type { MediaItem, PortfolioDocument } from "@/lib/content/schema";
import type { PublishRecord } from "@/lib/content/store";

export interface Issue {
  path: string;
  message: string;
}

export interface ConfirmOptions {
  title: string;
  body?: string;
  /** Optional bullet list under the body (e.g. what still uses an item). */
  items?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

/** unsaved: edits only in this browser · draft: saved but not live · live: the site matches the draft */
export type DraftStatus = "unsaved" | "draft" | "live";

export interface EditorApi {
  doc: PortfolioDocument;
  /** Immutable update: receives a deep copy to mutate. Marks the draft as unsaved. */
  update: (mutate: (draft: PortfolioDocument) => void) => void;
  /** Replaces the whole working copy (e.g. restoring an old version). Marks the draft as unsaved. */
  replaceDoc: (doc: PortfolioDocument) => void;
  addMedia: (media: MediaItem) => void;
  removeMedia: (mediaId: string) => void;
  /** Takes a draft the server just saved (e.g. after deleting a file) as the clean working copy. */
  applySaved: (doc: PortfolioDocument, hash: string) => void;
  notify: (message: string, kind?: "success" | "error" | "info") => void;
  /** In-app confirmation dialog; resolves to true when confirmed. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;

  status: DraftStatus;
  dirty: boolean;
  busy: boolean;
  issues: Issue[];
  clearIssues: () => void;
  /** Validates and stores the draft. The live site is not touched. */
  save: () => Promise<boolean>;
  /** Saves, then freezes a snapshot that the live site serves. */
  publish: (note: string) => Promise<boolean>;
  /** Drops unsaved edits and reloads the last saved draft. */
  discard: () => Promise<void>;

  /** What visitors currently see (null until the first publish). */
  published: { doc: PortfolioDocument; hash: string; publishedAt: string } | null;
  history: PublishRecord[];
  user: { username: string };
}

export const EditorContext = createContext<EditorApi | null>(null);

export function useEditor(): EditorApi {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used inside the dashboard shell");
  return ctx;
}
