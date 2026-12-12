-- =============================================================================
-- 002_education_gpa.sql — Optional GPA (IP/IPK) on education entries
-- =============================================================================

-- Existing rows get '' (no GPA).
ALTER TABLE tr_education ADD COLUMN szGpa VARCHAR(20) NOT NULL AFTER szDegree;
