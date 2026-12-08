BEGIN;

CREATE SCHEMA IF NOT EXISTS eip;

CREATE TABLE IF NOT EXISTS eip.users (
    id uuid PRIMARY KEY,
    name varchar(60) NOT NULL,
    email varchar(254) NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role varchar(16) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    status varchar(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'blocked')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    approved_at timestamptz,
    approved_by uuid REFERENCES eip.users(id) ON DELETE SET NULL,
    CONSTRAINT normalized_email CHECK (email = lower(trim(email)))
);

ALTER TABLE eip.users ADD COLUMN IF NOT EXISTS username varchar(32);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON eip.users(username) WHERE username IS NOT NULL;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'admin_username_format' AND conrelid = 'eip.users'::regclass
    ) THEN
        ALTER TABLE eip.users ADD CONSTRAINT admin_username_format CHECK (
            username IS NULL OR (role = 'admin' AND username = lower(trim(username)) AND username ~ '^[a-z][a-z0-9._-]{2,31}$')
        );
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS eip.sessions (
    token_hash char(64) PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES eip.users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON eip.sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON eip.sessions(expires_at);

CREATE TABLE IF NOT EXISTS eip.auth_throttle (
    bucket_key char(64) PRIMARY KEY,
    attempts integer NOT NULL DEFAULT 1,
    window_started timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS eip.student_progress (
    user_id uuid NOT NULL REFERENCES eip.users(id) ON DELETE CASCADE,
    lesson_id varchar(160) NOT NULL,
    completed boolean NOT NULL DEFAULT false,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, lesson_id)
);

COMMIT;
