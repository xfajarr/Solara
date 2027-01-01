export type NetworkId = "public" | "testnet";

export type Network = {
  id: NetworkId;
  label: string;
  horizon: string;
  passphrase: string;
  explorer: string;
  sorobanRpc: string;
  router: string;
  friendbot?: string;
};

export type AssetRef = { code: string; issuer: string | null };

export type Access = "quote" | "venue" | "issuer";

export type Unit = { name: string; of: string };

export type Asset = {
  id: string;
  code: string;
  issuer: string;
  domain: string;
  shelf: string;
  access: Access;
  name: string;
  want: string;
  about: string;
  icon: string;
  unit?: Unit;
  art?: boolean;
  logo?: boolean;
  logoOnDark?: boolean;
};

export type Source = AssetRef & { id: string; label: string; dollar?: boolean; icon: string; art?: boolean };

export type Shelf = { id: string; title: string; note: string };

export type Catalog = { assets: Asset[]; sources: Source[]; shelves: Shelf[] };

export type Offer =
  | { venue: "xoxno"; out: string; minOut: string; via: string[]; route: string; steps: number }
  | { venue: "sodax"; out: string; minOut: string; via: string[] }
  | { venue: "broker"; out: string; via: string[] };

export type BuyableOffer = Exclude<Offer, { venue: "broker" }>;

export type SwapRoute = { out: number; raw: string; path: AssetRef[]; hops: string[]; offer?: BuyableOffer };

export type BalanceLine = {
  asset_type: string;
  asset_code?: string;
  asset_issuer?: string;
  balance: string;
  limit?: string;
  selling_liabilities?: string;
  is_authorized?: boolean;
};

export type Account = {
  account_id: string;
  sequence: string;
  subentry_count: number;
  num_sponsoring?: number;
  num_sponsored?: number;
  balances: BalanceLine[];
};

export type Plan = { needsTrustline: boolean; destMin: string; maxFee: string; problems: string[] };

export type Outcome =
  | { status: "success"; hash: string }
  | { status: "failed"; hash: string; codes: string[] }
  | { status: "expired"; hash: string };
