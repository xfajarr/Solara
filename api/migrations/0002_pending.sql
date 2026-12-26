CREATE TABLE pending (
  network TEXT NOT NULL CHECK (network IN ('public', 'testnet')),
  hash TEXT NOT NULL,
  first_seen INTEGER NOT NULL,
  PRIMARY KEY (network, hash)
);
