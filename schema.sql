CREATE TABLE IF NOT EXISTS owner (
  id INTEGER PRIMARY KEY CHECK(id=1),
  verifier TEXT NOT NULL CHECK(length(verifier)=64)
);
CREATE TABLE IF NOT EXISTS sessions (
  digest TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS limits (
  bucket TEXT PRIMARY KEY,
  expires INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limits_expiry ON limits(expires);
CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  created INTEGER NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  topic TEXT NOT NULL,
  details TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0 CHECK(is_read IN (0,1)),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','active','resolved'))
);
CREATE INDEX IF NOT EXISTS recent ON enquiries(created DESC);
CREATE INDEX IF NOT EXISTS by_status ON enquiries(status,created DESC);
CREATE INDEX IF NOT EXISTS by_read ON enquiries(is_read,created DESC);
