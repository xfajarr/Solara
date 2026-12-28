import type { Asset } from "~/lib/stellar/types";

export const matches = (asset: Asset, query: string) => (asset.want + " " + asset.code + " " + asset.name).toLowerCase().includes(query.trim().toLowerCase());
