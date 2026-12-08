-- AlumNU database schema (SQLite).
--
-- Mirrors the data the fake API in src/api/ keeps in localStorage, split into
-- proper tables. Conventions:
--   * ids are TEXT, using the same ids as the seed files ('s1', 'a1', 'p1', ...).
--   * timestamps are ISO 8601 strings ('2026-11-17T15:00:00.000Z'); SQLite has
--     no date type, and ISO strings sort correctly as text.
--   * booleans are INTEGER 0/1.
--   * list fields (skills, tags, ...) live in their own tables with a
--     `position` column so their order is kept.
--   * allowed values (roles, statuses, types) match src/constants.js.

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Users: students and alumni share one table. Columns that only apply to one
-- role are NULL for the other.
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id                  TEXT PRIMARY KEY,
  role                TEXT NOT NULL CHECK (role IN ('student', 'alumni')),
  email               TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash       TEXT NOT NULL,
  first_name          TEXT NOT NULL DEFAULT '',
  last_name           TEXT NOT NULL DEFAULT '',
  pronouns            TEXT NOT NULL DEFAULT '',
  bio                 TEXT NOT NULL DEFAULT '',
  -- Education
  degree              TEXT,
  major               TEXT NOT NULL DEFAULT '',
  grad_year           INTEGER,
  minor               TEXT,            -- students
  second_major        TEXT,            -- alumni
  -- Alumni only
  current_title       TEXT,
  current_company     TEXT,
  location            TEXT,
  networking_status   TEXT CHECK (
                        networking_status IN ('open_to_referrals', 'open_to_chat', 'not_available')
                      ),
  -- Students only: the uploaded resume (just its name for now; no file storage yet)
  resume_file_name    TEXT,
  resume_uploaded_at  TEXT,
  -- Account state
  email_verified      INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0, 1)),
  onboarded           INTEGER NOT NULL DEFAULT 0 CHECK (onboarded IN (0, 1)),
  -- Settings page preferences as a JSON object; NULL = all defaults
  -- (see DEFAULT_SETTINGS in src/constants.js).
  settings            TEXT CHECK (settings IS NULL OR json_valid(settings)),
  created_at          TEXT NOT NULL,

  CHECK (role = 'alumni' OR networking_status IS NULL),
  CHECK (role = 'student' OR resume_file_name IS NULL)
);

CREATE TABLE user_skills (
  user_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  skill     TEXT NOT NULL,
  PRIMARY KEY (user_id, position)
);

-- Students: companies and roles they're aiming for (used for suggestions).
CREATE TABLE user_target_companies (
  user_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  company   TEXT NOT NULL,
  PRIMARY KEY (user_id, position)
);

CREATE TABLE user_target_roles (
  user_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  role      TEXT NOT NULL,
  PRIMARY KEY (user_id, position)
);

-- Profile links, keyed by platform (linkedin, github, website, ...).
CREATE TABLE user_links (
  user_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  platform  TEXT NOT NULL,
  url       TEXT NOT NULL,
  PRIMARY KEY (user_id, platform)
);

-- Work history. The frontend calls this `workHistory` for students and
-- `jobHistory` for alumni; it's the same shape, so it's one table.
CREATE TABLE work_history (
  id           INTEGER PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  position     INTEGER NOT NULL,
  company      TEXT NOT NULL DEFAULT '',
  title        TEXT NOT NULL DEFAULT '',
  start_date   TEXT,                   -- 'YYYY-MM'
  end_date     TEXT,                   -- 'YYYY-MM', NULL = current job
  description  TEXT,
  UNIQUE (user_id, position)
);

-- Alumni a student marked "Not interested" in their suggestions.
CREATE TABLE dismissed_suggestions (
  student_id  TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  alumni_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  PRIMARY KEY (student_id, alumni_id)
);

-- ---------------------------------------------------------------------------
-- Posts (written by alumni)
-- ---------------------------------------------------------------------------
CREATE TABLE posts (
  id          TEXT PRIMARY KEY,
  author_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('referral', 'hiring', 'advice', 'event')),
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  company     TEXT NOT NULL DEFAULT '',
  apply_by    TEXT,                    -- 'YYYY-MM-DD', optional
  created_at  TEXT NOT NULL
);

CREATE TABLE post_tags (
  post_id   TEXT NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  tag       TEXT NOT NULL,
  PRIMARY KEY (post_id, position)
);

CREATE INDEX posts_by_date ON posts (created_at DESC);
CREATE INDEX posts_by_author ON posts (author_id);

-- ---------------------------------------------------------------------------
-- Meetings (coffee chats on the calendar)
-- ---------------------------------------------------------------------------
CREATE TABLE meetings (
  id            TEXT PRIMARY KEY,
  alumni_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  student_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  start_at      TEXT NOT NULL,
  end_at        TEXT NOT NULL,
  topic         TEXT NOT NULL DEFAULT '',
  location      TEXT NOT NULL DEFAULT '',
  meeting_link  TEXT,
  status        TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled')),
  created_at    TEXT NOT NULL,
  CHECK (end_at > start_at)
);

CREATE INDEX meetings_by_alumni ON meetings (alumni_id, start_at);
CREATE INDEX meetings_by_student ON meetings (student_id, start_at);

-- ---------------------------------------------------------------------------
-- Conversations and messages
-- ---------------------------------------------------------------------------
CREATE TABLE conversations (
  id  TEXT PRIMARY KEY
);

CREATE TABLE conversation_participants (
  conversation_id  TEXT NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  user_id          TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  position         INTEGER NOT NULL,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX participants_by_user ON conversation_participants (user_id);

CREATE TABLE messages (
  id               TEXT PRIMARY KEY,
  conversation_id  TEXT NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  sender_id        TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type             TEXT NOT NULL CHECK (type IN ('text', 'referral_request', 'coffee_invite')),
  body             TEXT NOT NULL DEFAULT '',
  created_at       TEXT NOT NULL
);

CREATE INDEX messages_by_conversation ON messages (conversation_id, created_at);

-- Extra details for messages of type 'coffee_invite' (one row per message).
CREATE TABLE coffee_invites (
  message_id        TEXT PRIMARY KEY REFERENCES messages (id) ON DELETE CASCADE,
  start_at          TEXT NOT NULL,
  end_at            TEXT NOT NULL,
  duration_minutes  INTEGER NOT NULL CHECK (duration_minutes > 0),
  description       TEXT NOT NULL DEFAULT '',
  meeting_link      TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  responded_at      TEXT,
  -- Set when the student accepts and a meeting is created.
  meeting_id        TEXT REFERENCES meetings (id) ON DELETE SET NULL
);

-- Extra details for messages of type 'referral_request' (one row per message).
CREATE TABLE referral_requests (
  message_id        TEXT PRIMARY KEY REFERENCES messages (id) ON DELETE CASCADE,
  company           TEXT NOT NULL,
  role              TEXT NOT NULL,
  job_link          TEXT NOT NULL DEFAULT '',
  resume_file_name  TEXT,
  status            TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'accepted', 'declined')),
  responded_at      TEXT
);

-- Deleting an account removes every conversation that user was in, including
-- the other person's messages (same as deleteAccount() in src/api/auth.js).
-- Everything else the user owns is removed by ON DELETE CASCADE.
CREATE TRIGGER delete_user_conversations
BEFORE DELETE ON users
BEGIN
  DELETE FROM conversations
  WHERE id IN (SELECT conversation_id FROM conversation_participants WHERE user_id = OLD.id);
END;
