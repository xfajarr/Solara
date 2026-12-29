import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { busy, openHorizon, readHorizon, submitToHorizon } from "~/lib/relay.server";

const READABLE = /^(accounts|assets|paths|trade_aggregations|transactions)(\/[A-Za-z0-9_-]+)*$/;
const MAX_FORM = 96 * 1024;

const refuse = (status: number, error: string) => Response.json({ error }, { status });

export async function loader({ request, params }: LoaderFunctionArgs) {
  const name = params["*"] || "";
  if (!READABLE.test(name)) return refuse(404, "Not found.");
  const path = "/" + name + new URL(request.url).search;
  if (await busy(request)) return Response.redirect(openHorizon(path), 307);
  return readHorizon(path).catch(() => refuse(502, "Horizon did not answer."));
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.method !== "POST" || params["*"] !== "transactions") return refuse(405, "Not allowed.");
  const form = await request.text();
  if (form.length > MAX_FORM || !form.startsWith("tx=")) return refuse(400, "Send one transaction.");
  return submitToHorizon(form).catch(() => refuse(504, "Horizon did not answer."));
}
