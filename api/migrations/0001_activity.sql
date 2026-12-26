CREATE TABLE activity (
  network TEXT NOT NULL CHECK (network IN ('public', 'testnet')),
  hash TEXT NOT NULL,
  wallet TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('buy', 'deposit', 'withdraw')),
  venue TEXT NOT NULL,
  paid_code TEXT,
  paid_issuer TEXT,
  paid_amount TEXT,
  got_code TEXT,
  got_issuer TEXT,
  got_amount TEXT,
  at INTEGER NOT NULL,
  recorded_at INTEGER NOT NULL,
  PRIMARY KEY (network, hash)
);

CREATE INDEX activity_by_wallet ON activity (network, wallet, at DESC);
CREATE INDEX activity_by_time ON activity (network, at);
