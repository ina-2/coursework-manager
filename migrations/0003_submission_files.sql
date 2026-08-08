CREATE TABLE submission_files (
  id text PRIMARY KEY,
  task_id text NOT NULL,
  user_id text NOT NULL,
  filename text NOT NULL,
  content_type text NOT NULL,
  size integer NOT NULL CHECK (size > 0 AND size <= 5242880),
  content bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (task_id,user_id) REFERENCES submissions(task_id,user_id) ON DELETE CASCADE
);

CREATE INDEX submission_files_submission_idx ON submission_files(task_id,user_id);
