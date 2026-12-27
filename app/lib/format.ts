import type { Asset, Source } from "./stellar/types.ts";

export type Formatted = { text: string; label: string | null };

const MISSING = "—";
const SUBSCRIPT = "₀₁₂₃₄₅₆₇₈₉";

export const locale = () => (typeof navigator === "undefined" ? "en-US" : navigator.language);

function plain(value: number, decimals: number, locale: string): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: decimals }).format(value);
}

function decimalMark(locale: string): string {
  return new Intl.NumberFormat(locale).formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? ".";
}

function tiny(value: number, digits: number, locale: string): Formatted {
  const zeros = -Math.floor(Math.log10(value)) - 1;
  const significant = Math.round(value * 10 ** (zeros + digits)).toString().replace(/0+$/, "") || "0";
  if (zeros < 3) return { text: plain(value, zeros + digits, locale), label: null };
  const sub = String(zeros).split("").map((digit) => SUBSCRIPT[Number(digit)]).join("");
  return {
    text: "0" + decimalMark(locale) + "0" + sub + significant,
    label: value.toFixed(zeros + digits).replace(/0+$/, "")
  };
}

export function formatTokens(amount: number, unitPrice: number | null, locale: string): Formatted {
  if (!Number.isFinite(amount)) return { text: MISSING, label: null };
  if (amount === 0) return { text: "0", label: null };
  if (amount >= 1e6) return { text: plain(amount / 1e6, 2, locale) + "M", label: null };
  if (amount >= 1e4) return { text: plain(amount / 1e3, 1, locale) + "K", label: null };
  if (amount < 0.001) return tiny(amount, 3, locale);
  const decimals = unitPrice && unitPrice > 0
    ? Math.min(6, Math.max(0, Math.ceil(-Math.log10(0.01 / unitPrice))))
    : Math.min(6, Math.max(0, 3 - Math.floor(Math.log10(amount))));
  return { text: plain(amount, decimals, locale), label: null };
}

export function formatPrice(price: number | null | undefined, locale: string): Formatted {
  if (price == null || !Number.isFinite(price)) return { text: MISSING, label: null };
  if (price === 0) return { text: "$0", label: null };
  if (price < 0.001) {
    const small = tiny(price, 3, locale);
    return { text: "$" + small.text, label: small.label ? "$" + small.label : null };
  }
  const decimals = price >= 100 ? 2 : price >= 1 ? 3 : 4;
  return { text: "$" + plain(price, decimals, locale), label: null };
}

export function formatPercent(value: number | null | undefined, locale: string): string {
  if (value == null || !Number.isFinite(value)) return MISSING;
  if (value === 0) return "0%";
  if (Math.abs(value) < 0.01) return (value < 0 ? ">-" : "<") + plain(0.01, 2, locale) + "%";
  return plain(value, 2, locale) + "%";
}

export function formatUsd(value: number | null | undefined, locale: string): string {
  if (value == null || !Number.isFinite(value)) return MISSING;
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatDollars(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 2 }).format(value);
}

export function formatMoney(value: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: currency === "USD" ? "narrowSymbol" : "code", minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(value);
}

export function formatEarned(value: number, source: Source, locale: string): string {
  if (!Number.isFinite(value)) return MISSING;
  if (source.dollar) return value > 0 && value < 0.01 ? "<$0.01" : new Intl.NumberFormat(locale, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 2 }).format(value);
  return (value > 0 && value < 0.01 ? "<0.01" : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)) + " " + source.code;
}

export const formatClock = (date: Date, locale: string) => new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(date);

export const shortAddress = (address: string) => address.slice(0, 4) + "…" + address.slice(-4);

export const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const inWords = (asset: Asset, text: string) => (asset.unit ? text + " " + asset.unit.name + (text === "1" ? "" : "s") + " of " + asset.unit.of : text + " " + asset.code);
