import { issuerBondPrices } from "~/lib/bonds.server";

export async function loader() {
  try {
    return Response.json(await issuerBondPrices(), { headers: { "Cache-Control": "public, max-age=300" } });
  } catch (error) {
    return Response.json({ error: "Issuer prices are not available right now." }, { status: 502 });
  }
}
