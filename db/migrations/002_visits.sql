-- =============================================================================
-- 002_visits.sql — visitor statistics for the dashboard
--
-- One row per visitor per day. A "visitor" is an anonymous hash of
-- day + IP address + browser, salted on the server: the IP itself is never
-- stored, and the same person gets a different hash the next day, so nobody
-- can be followed across days. No cookies are involved.
-- =============================================================================

CREATE TABLE IF NOT EXISTS tr_visit (
  szVisitId         VARCHAR(48)  NOT NULL,
  szDay             VARCHAR(10)  NOT NULL,
  szVisitorHash     VARCHAR(32)  NOT NULL,
  iViews            INT          NOT NULL DEFAULT 1,
  szReferrerHost    VARCHAR(255) NOT NULL DEFAULT '',
  szDevice          VARCHAR(10)  NOT NULL DEFAULT 'desktop',
  szCountry         VARCHAR(2)   NOT NULL DEFAULT '',
  bIsDeleted        TINYINT(1)   NOT NULL DEFAULT 0,
  bIsActive         TINYINT(1)   NOT NULL DEFAULT 1,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL DEFAULT 'SYSTEM',
  PRIMARY KEY (szVisitId),
  KEY ix_visit_day (szDay)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
