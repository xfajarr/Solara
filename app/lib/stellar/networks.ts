import type { Network, NetworkId } from "./types.ts";

export const NETWORKS: Record<NetworkId, Network> = {
  public: {
    id: "public",
    label: "Mainnet",
    horizon: "https://horizon.stellar.org",
    passphrase: "Public Global Stellar Network ; September 2015",
    explorer: "https://stellar.expert/explorer/public",
    sorobanRpc: "https://mainnet.sorobanrpc.com",
    router: "CCVENFSVCBYDHVOACFZXMNNYVOZ3LKXPZYU5LUI4N7KTXOKRVYD7F3TR"
  },
  testnet: {
    id: "testnet",
    label: "Testnet",
    horizon: "https://horizon-testnet.stellar.org",
    passphrase: "Test SDF Network ; September 2015",
    explorer: "https://stellar.expert/explorer/testnet",
    sorobanRpc: "https://soroban-testnet.stellar.org",
    router: "CDGKMWUG4AU57SPACUEHBC7IFTXBH4U6FREJYZLEE7WOCGKWFZDEQMTL",
    friendbot: "https://friendbot.stellar.org"
  }
};

export const HORIZON = NETWORKS.public.horizon;
