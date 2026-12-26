const STROOPS_PER_UNIT = 10000000n;

export function parseAmount(text: string): string | null {
  const value = String(text).trim().replace(",", ".");
  if (!/^\d{1,10}(\.\d{1,7})?$/.test(value) || Number(value) <= 0) return null;
  return value;
}

export function toStroops(amount: string): bigint {
  const [whole, fraction = ""] = String(amount).split(".");
  return BigInt(whole) * STROOPS_PER_UNIT + BigInt((fraction + "0000000").slice(0, 7));
}

export function fromStroops(stroops: bigint): string {
  const whole = stroops / STROOPS_PER_UNIT;
  const fraction = (stroops % STROOPS_PER_UNIT).toString().padStart(7, "0");
  return whole + "." + fraction;
}

export function trimAmount(amount: string): string {
  return amount.includes(".") ? amount.replace(/0+$/, "").replace(/\.$/, "") : amount;
}

export function minReceive(quotedAmount: string, slippageBps: number): string {
  return fromStroops(toStroops(quotedAmount) * BigInt(10000 - slippageBps) / 10000n);
}

export function priceImpact(amount: number, out: number, referenceAmount: number, referenceOut: number): number | null {
  if (!(amount > 0 && out > 0 && referenceAmount > 0 && referenceOut > 0)) return null;
  const impact = 1 - (out / amount) / (referenceOut / referenceAmount);
  return impact > 0 ? impact : 0;
}
