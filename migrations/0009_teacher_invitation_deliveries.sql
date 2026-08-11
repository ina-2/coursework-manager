CREATE TABLE teacher_invitation_deliveries (
  id text PRIMARY KEY,
  invitation_id text NOT NULL REFERENCES teacher_invitations(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('invitation','registration_complete')),
  status text NOT NULL CHECK (status IN ('pending','sent','failed','bounced')),
  is_resend boolean NOT NULL DEFAULT false,
  provider_message_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status NOT IN ('sent','bounced') OR provider_message_id IS NOT NULL)
);

CREATE INDEX teacher_invitation_deliveries_invitation_idx
  ON teacher_invitation_deliveries(invitation_id,created_at DESC);

CREATE INDEX teacher_invitation_deliveries_status_idx
  ON teacher_invitation_deliveries(status,updated_at DESC);
