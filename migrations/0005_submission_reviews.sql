ALTER TABLE submissions ADD COLUMN reviewed_at timestamptz;
ALTER TABLE submissions ADD COLUMN reviewed_by text REFERENCES users(id) ON DELETE SET NULL;

UPDATE tasks SET default_score = NULL;
UPDATE submissions s
SET reviewed_at = s.submitted_at,
    reviewed_by = t.creator_id
FROM tasks t
WHERE s.task_id = t.id
  AND s.score IS NOT NULL;

CREATE INDEX submissions_reviewed_idx ON submissions(task_id,reviewed_at);
