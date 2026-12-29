import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

// Chỉ thêm phần tử mới vào cuối, không sửa phần tử cũ: bản app cũ phải chạy được
// với database mới sau khi deployer quay lại image trước.
const MIGRATIONS = [
  `CREATE TABLE users (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     google_sub TEXT NOT NULL,
     email TEXT NOT NULL,
     name TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     last_login_at INTEGER NOT NULL,
     CONSTRAINT users_google_sub_key UNIQUE (google_sub)
   );
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL,
     created_at INTEGER NOT NULL,
     expires_at INTEGER NOT NULL,
     CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id)
   );
   CREATE INDEX sessions_user_id_idx ON sessions (user_id);
   CREATE TABLE oauth_states (
     state TEXT PRIMARY KEY,
     verifier TEXT NOT NULL,
     expires_at INTEGER NOT NULL
   );
   CREATE TABLE todos (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     title TEXT NOT NULL,
     done INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL,
     CONSTRAINT todos_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id)
   );
   CREATE INDEX todos_user_id_idx ON todos (user_id);
   CREATE TABLE feedback (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     message TEXT NOT NULL,
     page TEXT NOT NULL,
     app_version TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending',
     slack_ts TEXT,
     created_at INTEGER NOT NULL,
     CONSTRAINT feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id),
     CONSTRAINT feedback_status_check CHECK (status IN ('pending', 'notified', 'done'))
   );
   CREATE TABLE outbox (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     feedback_id INTEGER,
     text TEXT NOT NULL,
     attempts INTEGER NOT NULL DEFAULT 0,
     next_attempt_at INTEGER NOT NULL,
     sent_at INTEGER,
     CONSTRAINT outbox_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES feedback(id)
   );
   CREATE INDEX outbox_next_attempt_at_idx ON outbox (next_attempt_at) WHERE sent_at IS NULL;`,
  `CREATE TABLE feedback_progress (
     feedback_id INTEGER PRIMARY KEY,
     hermes_started_at INTEGER,
     pr_number INTEGER,
     pr_url TEXT,
     pr_state TEXT,
     pr_opened_at INTEGER,
     pr_closed_at INTEGER,
     ci TEXT,
     ci_at INTEGER,
     release TEXT,
     release_at INTEGER,
     deployed_at INTEGER,
     CONSTRAINT feedback_progress_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES feedback(id),
     CONSTRAINT feedback_progress_pr_state_check CHECK (pr_state IN ('open', 'closed', 'merged')),
     CONSTRAINT feedback_progress_ci_check CHECK (ci IN ('running', 'success', 'failure')),
     CONSTRAINT feedback_progress_release_check CHECK (release IN ('running', 'failure'))
   );
   CREATE INDEX feedback_user_id_idx ON feedback (user_id);
   CREATE INDEX outbox_feedback_id_idx ON outbox (feedback_id);`,
  `CREATE TABLE workflows (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     enabled INTEGER NOT NULL DEFAULT 1,
     config TEXT,
     applied_revision TEXT,
     apply_error TEXT,
     created_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL,
     CONSTRAINT workflows_name_key UNIQUE (name)
   );
   INSERT INTO workflows (id, name, created_at, updated_at) VALUES (1, 'Góp ý chung', unixepoch() * 1000, unixepoch() * 1000);
   ALTER TABLE feedback ADD COLUMN workflow_id INTEGER CONSTRAINT feedback_workflow_id_fkey REFERENCES workflows(id);
   CREATE INDEX feedback_workflow_id_idx ON feedback (workflow_id);`,
  'DROP TABLE todos;',
  'ALTER TABLE users ADD COLUMN blocked_at INTEGER;',
  `ALTER TABLE feedback ADD COLUMN closed_at INTEGER;
   ALTER TABLE feedback ADD COLUMN close_reason TEXT;`,
];

export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const { user_version: version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let i = version; i < MIGRATIONS.length; i++) {
    transaction(db, () => {
      db.exec(MIGRATIONS[i]!);
      db.exec(`PRAGMA user_version = ${i + 1}`);
    });
  }
  return db;
}

export function transaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
