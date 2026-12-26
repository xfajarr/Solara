import { useState } from "react";
import type { Asset, Source } from "~/lib/stellar/types";

const SOURCE_SIGNS: Record<string, string> = { USDC: "$", XLM: "XL", EURC: "€" };

const PLACE_LOGOS: Record<string, string> = { Blend: "blend", BLNT: "blnt", "Gami Labs": "gami", XOXNO: "xoxno" };

const initials = (code: string) => code.replace(/^y/, "").slice(0, 2).toUpperCase();

export function Coin({ asset }: { asset: Asset }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <span className={"coin coin--" + asset.shelf} aria-hidden="true">{initials(asset.code)}</span>;
  const look = (asset.logo ? " coin--logo" : "") + (asset.logoOnDark ? " coin--logo-dark" : "") + (asset.art ? " coin--art" : "");
  return <img className={"coin" + look} src={"/" + asset.icon} alt="" width={96} height={96} onError={() => setBroken(true)} />;
}

export function SourceCoin({ source }: { source: Source }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <span className={"coin coin--" + source.code.toLowerCase()} aria-hidden="true">{SOURCE_SIGNS[source.code]}</span>;
  return <img className={"coin" + (source.art ? " coin--art" : "")} src={"/" + source.icon} alt="" width={96} height={96} onError={() => setBroken(true)} />;
}

export function PlaceCoin({ place, source }: { place: string; source: Source }) {
  const [broken, setBroken] = useState(false);
  const logo = PLACE_LOGOS[place];
  if (!logo || broken) return <SourceCoin source={source} />;
  return (
    <span className="coin-pair">
      <img className="coin" src={"/assets/platforms/" + logo + ".png"} alt="" width={96} height={96} onError={() => setBroken(true)} />
      <SourceCoin source={source} />
    </span>
  );
}

export function UnknownCoin({ code }: { code: string }) {
  return <span className="coin coin--test" aria-hidden="true">{code.slice(0, 2).toUpperCase()}</span>;
}
