import type { Href } from "expo-router";
import type { Asset } from "~/lib/stellar/types";

export const assetPath = (asset: Asset): Href => ({ pathname: "/asset/[code]", params: { code: asset.code.toLowerCase() } });
export const SIGNED_IN_PATH = "/signed-in";
