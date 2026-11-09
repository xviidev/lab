CREATE TABLE IF NOT EXISTS text_share (
  receive_key TEXT PRIMARY KEY NOT NULL,
  send_key TEXT UNIQUE NOT NULL,
  expires_at INTEGER NOT NULL,
  text TEXT
);

CREATE INDEX IF NOT EXISTS text_share_expiry ON text_share (expires_at);

CREATE TABLE IF NOT EXISTS text_share_limits (
  bucket INTEGER NOT NULL,
  ip TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  PRIMARY KEY (bucket, ip)
);
