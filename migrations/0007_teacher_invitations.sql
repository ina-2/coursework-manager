ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student','teacher','admin'));

CREATE TABLE teacher_invitations (
  id text PRIMARY KEY,
  email text NOT NULL CHECK (email = lower(btrim(email))),
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) = 64),
  created_by text NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  used_by text REFERENCES users(id),
  revoked_at timestamptz,
  revoked_by text REFERENCES users(id),
  CHECK (expires_at > created_at),
  CHECK ((used_at IS NULL) = (used_by IS NULL)),
  CHECK ((revoked_at IS NULL) = (revoked_by IS NULL))
);

CREATE INDEX teacher_invitations_email_idx ON teacher_invitations(email,created_at DESC);
CREATE INDEX teacher_invitations_active_idx ON teacher_invitations(email,expires_at) WHERE used_at IS NULL AND revoked_at IS NULL;

CREATE TABLE auth_audit_logs (
  id text PRIMARY KEY,
  action text NOT NULL,
  result text NOT NULL CHECK (result IN ('success','failure')),
  actor_user_id text REFERENCES users(id) ON DELETE SET NULL,
  actor_role text,
  target_user_id text REFERENCES users(id) ON DELETE SET NULL,
  target_email text,
  invitation_id text REFERENCES teacher_invitations(id) ON DELETE SET NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX auth_audit_logs_time_idx ON auth_audit_logs(occurred_at DESC);
CREATE INDEX auth_audit_logs_actor_idx ON auth_audit_logs(actor_user_id,occurred_at DESC);
