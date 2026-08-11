UPDATE teacher_invitations invitation
SET revoked_at = now(),
    revoked_by = invitation.created_by
FROM users
WHERE users.email = invitation.email
  AND invitation.used_at IS NULL
  AND invitation.revoked_at IS NULL;

WITH duplicate_invitations AS (
  SELECT id,
         row_number() OVER (PARTITION BY email ORDER BY created_at DESC, id DESC) AS position
  FROM teacher_invitations
  WHERE used_at IS NULL
    AND revoked_at IS NULL
)
UPDATE teacher_invitations invitation
SET revoked_at = now(),
    revoked_by = invitation.created_by
FROM duplicate_invitations duplicate
WHERE invitation.id = duplicate.id
  AND duplicate.position > 1;

CREATE UNIQUE INDEX teacher_invitations_one_open_per_email_idx
  ON teacher_invitations(email)
  WHERE used_at IS NULL AND revoked_at IS NULL;
