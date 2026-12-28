export type EarnVenue = { kind: "pool" | "vault"; contract: string; place: string; name: string; closed?: boolean };

type Listing = EarnVenue & { project: string; match: string };

const VENUES: Listing[] = [
  { project: "blend-pools-v2", match: "Fixed Pool", kind: "pool", contract: "CAJJZSGMMM3PD7N33TAPHGBUGTB43OC73HVIK2L2G6BNGGGYOSSYBXBD", place: "Blend", name: "Fixed Pool" },
  { project: "blend-pools-v2", match: "YieldBlox Pool", kind: "pool", contract: "CCCCIQSDILITHMM7PBSLVDT5MISSY7R26MNZXCX4H7J5JQ5FPIYOGYFS", place: "Blend", name: "YieldBlox Pool" },
  { project: "blend-pools-v2", match: "Fixed v2.1 Pool", kind: "pool", contract: "CBAKAZUEJBAFA2DCGBRS2WKJT3FNIMJBHTFL76AY7XMAVEINQNNIQWAO", place: "Blend", name: "Fixed v2.1 Pool" },
  { project: "blnt-v3", match: "Fixed Pool V3", kind: "pool", contract: "CACSQWCMKG45TUHCQ3LXHOB7YEEJH4W376ZHQPXH2IZ3TE4NJHFZMCY7", place: "BLNT", name: "Fixed Pool V3" },
  { project: "blnt-v3", match: "YieldBlent Pool", kind: "pool", contract: "CAUTPSQDAJEUV5XEU3EXFVYRGDJLEJGVTFJCFZCSPTDCREAMZ573VF4D", place: "BLNT", name: "YieldBlent Pool", closed: true },
  { project: "gami-labs", match: "EARNUSDC", kind: "vault", contract: "CCL3WITWFFXIHV2I52ECV5DPIEOFSTU3PBPR53ILPLF2IP5KHECXRUTY", place: "Gami Labs", name: "earnUSDC vault" },
  { project: "gami-labs", match: "EARNXLM", kind: "vault", contract: "CC6TRAPQD3NK7THUKWPV5SL2JHKQGNXZVB6S6MVYFSLRWAKEFUWZKZ7J", place: "Gami Labs", name: "earnXLM vault" }
];

export const SODAX_ASSET_MANAGER = "CCGF33A4CO6D3BXFEKPXVCFCZBK76I3AQOZK6KIKRPAWAZR3632WHCJ3";

export const TEST_VENUE: EarnVenue = { kind: "pool", contract: "CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF", place: "Blend", name: "Testnet pool" };

export function venueFor(pool: { project: string; poolMeta: string | null; symbol: string }): EarnVenue | null {
  return VENUES.find((venue) => venue.project === pool.project && (venue.match === pool.poolMeta || venue.match === pool.symbol)) || null;
}

export function venueAt(contract: string): string | null {
  const venue = [...VENUES, TEST_VENUE].find((listed) => listed.contract === contract);
  return venue ? venue.place + ", " + venue.name : null;
}

export function venuesFor(code: string): EarnVenue[] {
  return VENUES.filter((venue) => venue.kind === "pool" || venue.match === "EARN" + code);
}
