CREATE TABLE markets (
  id TEXT PRIMARY KEY,
  price REAL,
  change_7d REAL,
  volume_7d REAL NOT NULL DEFAULT 0,
  market_cap REAL,
  holders INTEGER,
  spark TEXT NOT NULL DEFAULT '[]',
  traded_at INTEGER,
  updated_at INTEGER NOT NULL
);
