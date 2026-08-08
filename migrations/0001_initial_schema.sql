CREATE TABLE users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('student','teacher')),
  avatar_url text NOT NULL,
  bio text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE courses (
  id text PRIMARY KEY,
  name text NOT NULL,
  short_name text NOT NULL,
  color text NOT NULL,
  soft_color text NOT NULL,
  room text NOT NULL,
  schedule text NOT NULL,
  teacher_id text NOT NULL REFERENCES users(id)
);

CREATE TABLE course_members (
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (course_id,user_id)
);

CREATE TABLE tasks (
  id text PRIMARY KEY,
  title text NOT NULL,
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  creator_id text NOT NULL REFERENCES users(id),
  due_at timestamptz NOT NULL,
  max_score integer NOT NULL CHECK (max_score > 0),
  default_score integer CHECK (default_score >= 0 AND default_score <= max_score),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE submissions (
  task_id text NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text text NOT NULL DEFAULT '',
  score integer CHECK (score >= 0),
  submitted_at timestamptz,
  PRIMARY KEY (task_id,user_id)
);

CREATE TABLE study_groups (
  id text PRIMARY KEY,
  name text NOT NULL,
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  color text NOT NULL
);

CREATE TABLE group_members (
  group_id text NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id,user_id)
);

CREATE TABLE group_tasks (
  id text PRIMARY KEY,
  group_id text NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_at timestamptz NOT NULL
);

CREATE TABLE group_task_assignees (
  task_id text NOT NULL REFERENCES group_tasks(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  PRIMARY KEY (task_id,user_id)
);

CREATE TABLE friendships (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id <> friend_id),
  PRIMARY KEY (user_id,friend_id)
);
