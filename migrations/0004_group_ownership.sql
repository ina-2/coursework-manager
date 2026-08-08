ALTER TABLE study_groups ADD COLUMN created_by text REFERENCES users(id) ON DELETE SET NULL;

UPDATE study_groups g
SET created_by = (
  SELECT gm.user_id
  FROM group_members gm
  WHERE gm.group_id = g.id
  ORDER BY gm.user_id
  LIMIT 1
)
WHERE created_by IS NULL;

CREATE INDEX study_groups_created_by_idx ON study_groups(created_by);
