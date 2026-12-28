import type { NetworkId } from "~/lib/stellar/types";

export type Every = "week" | "month";
export type RepeatPlan = { id: string; network: NetworkId; asset: string; source: string; amount: string; every: Every; next: number };

const KEY = "solara.plans";
const REMINDER_HOUR = 9;

export function after(from: number, every: Every): number {
  const date = new Date(from);
  if (every === "week") {
    date.setDate(date.getDate() + 7);
    return date.getTime();
  }
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + 1);
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  return date.getTime();
}

export const isDue = (plan: RepeatPlan, now: number) => plan.next <= now;

export const settled = (plan: RepeatPlan, now: number): RepeatPlan => ({ ...plan, next: after(now, plan.every) });

export function readPlans(text: string | null): RepeatPlan[] {
  try {
    const found: unknown = JSON.parse(text || "[]");
    return Array.isArray(found) ? found.filter((plan) => plan && typeof plan.id === "string" && typeof plan.next === "number" && (plan.every === "week" || plan.every === "month")) : [];
  } catch {
    return [];
  }
}

export const loadPlans = () => readPlans(localStorage.getItem(KEY));
export const storePlans = (plans: RepeatPlan[]) => localStorage.setItem(KEY, JSON.stringify(plans));

const stamp = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("") + "T" + String(REMINDER_HOUR).padStart(2, "0") + "0000";

export function calendarLink(plan: RepeatPlan, title: string, url: string): string {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Solara//Repeat buy//EN", "BEGIN:VEVENT",
    "UID:" + plan.id + "@solara", "DTSTART:" + stamp(new Date(plan.next)),
    "RRULE:FREQ=" + (plan.every === "week" ? "WEEKLY" : "MONTHLY"),
    "SUMMARY:" + title, "URL:" + url, "END:VEVENT", "END:VCALENDAR"
  ];
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n"));
}
