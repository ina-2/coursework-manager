CREATE INDEX sessions_user_expires_idx ON sessions(user_id,expires_at);
CREATE INDEX course_members_user_idx ON course_members(user_id);
CREATE INDEX tasks_course_due_idx ON tasks(course_id,due_at);
CREATE INDEX submissions_user_idx ON submissions(user_id);
CREATE INDEX group_members_user_idx ON group_members(user_id);
CREATE INDEX group_tasks_group_due_idx ON group_tasks(group_id,due_at);
CREATE INDEX friendships_friend_idx ON friendships(friend_id);
