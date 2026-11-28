-- =============================================================================
-- 001_init.sql — Portfolio CMS schema for MySQL
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Security
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ms_user (
  szUserId          VARCHAR(48)  NOT NULL,
  szUsername        VARCHAR(320) NOT NULL,
  szPasswordHash    VARCHAR(100) NOT NULL,
  dtmLastLoginAt    VARCHAR(30)  NOT NULL,
  bIsActive         BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  PRIMARY KEY (szUserId),
  UNIQUE KEY ux_ms_user_username (szUsername)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_user_session (
  szTokenHash       CHAR(64)     NOT NULL,
  szUserId          VARCHAR(48)  NOT NULL,
  dtmExpiresAt      VARCHAR(30)  NOT NULL,
  PRIMARY KEY (szTokenHash),
  KEY ix_tr_user_session_user (szUserId),
  CONSTRAINT fk_tr_user_session_user FOREIGN KEY (szUserId) REFERENCES ms_user (szUserId) ON DELETE CASCADE
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- -----------------------------------------------------------------------------
-- Master Data
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ms_media (
  szMediaId         VARCHAR(48)  NOT NULL,
  szFileName        VARCHAR(300) NOT NULL,
  szMimeType        VARCHAR(150) NOT NULL,
  iSizeBytes        INT          NOT NULL,
  szExternalUrl     VARCHAR(2000) NOT NULL,
  binContent        LONGBLOB     NOT NULL,
  szChecksum        VARCHAR(64)  NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szMediaId),
  KEY ix_ms_media_checksum (szChecksum),
  CONSTRAINT ck_ms_media_source CHECK (szExternalUrl <> '' OR iSizeBytes > 0)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS ms_profile (
  szProfileId       VARCHAR(48)  NOT NULL,
  szFullName        VARCHAR(150) NOT NULL,
  szJobTitle        VARCHAR(150) NOT NULL,
  szShortBio        TEXT         NOT NULL,
  szAboutDescription TEXT        NOT NULL,
  szCvMediaId       VARCHAR(48)  NOT NULL,
  szCvFileName      VARCHAR(200) NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szProfileId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS ms_organization (
  szOrganizationId  VARCHAR(48)  NOT NULL,
  szName            VARCHAR(200) NOT NULL,
  szWebsiteUrl      VARCHAR(2000) NOT NULL,
  szLogoMediaId     VARCHAR(48)  NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  bIsActive         BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szOrganizationId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS ms_technology (
  szTechnologyId    VARCHAR(48)  NOT NULL,
  szName            VARCHAR(100) NOT NULL,
  szIconKey         VARCHAR(100) NOT NULL,
  szIconMediaId     VARCHAR(48)  NOT NULL,
  bIsSkill          BOOLEAN      NOT NULL,
  iSkillOrder       INT          NOT NULL,
  szCertificateMediaId VARCHAR(48) NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  bIsActive         BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szTechnologyId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- -----------------------------------------------------------------------------
-- Portfolio Entries
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tr_experience (
  szExperienceId    VARCHAR(48)  NOT NULL,
  szOrganizationId  VARCHAR(48)  NOT NULL,
  szEmploymentType  VARCHAR(50)  NOT NULL,
  szRoleTitle       VARCHAR(200) NOT NULL,
  szStartDate       VARCHAR(7)   NOT NULL,
  szEndDate         VARCHAR(7)   NOT NULL,
  bIsCurrent        BOOLEAN      NOT NULL,
  szPeriodNote      VARCHAR(200) NOT NULL,
  szDescription     TEXT         NOT NULL,
  iSortOrder        INT          NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  bIsActive         BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szExperienceId),
  CONSTRAINT fk_tr_experience_org FOREIGN KEY (szOrganizationId) REFERENCES ms_organization (szOrganizationId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_education (
  szEducationId     VARCHAR(48)  NOT NULL,
  szOrganizationId  VARCHAR(48)  NOT NULL,
  szDegree          VARCHAR(200) NOT NULL,
  szStartDate       VARCHAR(7)   NOT NULL,
  szEndDate         VARCHAR(7)   NOT NULL,
  bIsCurrent        BOOLEAN      NOT NULL,
  szPeriodNote      VARCHAR(200) NOT NULL,
  iSortOrder        INT          NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  bIsActive         BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szEducationId),
  CONSTRAINT fk_tr_education_org FOREIGN KEY (szOrganizationId) REFERENCES ms_organization (szOrganizationId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_project (
  szProjectId       VARCHAR(48)  NOT NULL,
  szTitle           VARCHAR(200) NOT NULL,
  szSummary         TEXT         NOT NULL,
  jsImageMediaIds   JSON         NOT NULL,
  jsTechnologyIds   JSON         NOT NULL,
  szGithubUrl       VARCHAR(2000) NOT NULL,
  szLiveUrl         VARCHAR(2000) NOT NULL,
  iSortOrder        INT          NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  bIsActive         BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szProjectId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_project_detail (
  szProjectDetailId VARCHAR(48)  NOT NULL,
  szProjectId       VARCHAR(48)  NOT NULL,
  szHeading         VARCHAR(150) NOT NULL,
  szBody            TEXT         NOT NULL,
  iSortOrder        INT          NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szProjectDetailId),
  KEY ix_tr_project_detail_project (szProjectId),
  CONSTRAINT fk_tr_project_detail_project FOREIGN KEY (szProjectId) REFERENCES tr_project (szProjectId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE IF NOT EXISTS tr_social_link (
  szSocialLinkId    VARCHAR(48)  NOT NULL,
  szDisplayName     VARCHAR(150) NOT NULL,
  szUrl             VARCHAR(2000) NOT NULL,
  szIconKey         VARCHAR(100) NOT NULL,
  szIconMediaId     VARCHAR(48)  NOT NULL,
  iSortOrder        INT          NOT NULL,
  bIsDeleted        BOOLEAN      NOT NULL,
  bIsActive         BOOLEAN      NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  dtmLastUpdatedAt  VARCHAR(30)  NOT NULL,
  szUpdatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szSocialLinkId)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- -----------------------------------------------------------------------------
-- Write-Once Records
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tr_publish_history (
  szPublishId       VARCHAR(48)  NOT NULL,
  szContentHash     CHAR(64)     NOT NULL,
  szSnapshotJson    LONGTEXT     NOT NULL,
  szNote            VARCHAR(300) NOT NULL,
  dtmCreatedAt      VARCHAR(30)  NOT NULL,
  szCreatedBy       VARCHAR(48)  NOT NULL,
  PRIMARY KEY (szPublishId),
  KEY ix_tr_publish_history_created (dtmCreatedAt)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
