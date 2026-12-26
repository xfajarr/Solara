import { useState } from "react";
import { Sheet, SheetHead } from "~/components/Sheet";
import { project, sampled } from "~/lib/estimate";
import { formatEarned, formatPercent, locale } from "~/lib/format";
import { parseAmount } from "~/lib/stellar/amounts";
import { useSession } from "~/session";

type EstimateSheetProps = { rate: number; where: string; target: boolean; onDeposit?: (amount: string) => void; onClose: () => void };
type FigureProps = { label: string; value: string; onChange: (value: string) => void };

const TERMS = [{ label: "1 year", months: 12 }, { label: "2 years", months: 24 }, { label: "5 years", months: 60 }];
const MOST_BARS = 24;
const LARGEST = 1e9;

const amountOf = (text: string) => Math.min(Math.max(Number(text.trim().replace(",", ".")) || 0, 0), LARGEST);

function Figure({ label, value, onChange }: FigureProps) {
  return (
    <input
      className="choice choice--amount" inputMode="decimal" autoComplete="off" aria-label={label}
      value={value} onChange={(event) => onChange(event.target.value)}
      style={{ width: "calc(" + Math.max(value.length, 1) + " * (1ch - 0.05em) + 0.84em)" }}
    />
  );
}

export function EstimateSheet({ rate, where, target, onDeposit, onClose }: EstimateSheetProps) {
  const { source, amountText } = useSession();
  const [start, setStart] = useState(parseAmount(amountText) ? amountText : "100");
  const [monthly, setMonthly] = useState("10");
  const [term, setTerm] = useState(TERMS[1]);

  const first = amountOf(start);
  const added = amountOf(monthly);
  const steps = project(first, added, rate, term.months);
  const last = steps[steps.length - 1];
  const total = last.paidIn + last.interest;
  const money = (value: number) => formatEarned(value, source, locale());
  const end = new Date(new Date().setMonth(new Date().getMonth() + term.months));
  const month = (style: "long" | "short") => new Intl.DateTimeFormat(locale(), { month: style, year: "numeric" }).format(end);
  const deposit = parseAmount(start);

  return (
    <Sheet onClose={onClose} labelledBy="estimate-title" className="review">
      <SheetHead id="estimate-title" title="Estimate earnings" onClose={onClose} />
      <div className="ask ask--sheet">
        <p className="ask__line"><span className="ask__word">I put in</span><Figure label={"Amount you put in now, in " + source.code} value={start} onChange={setStart} /><span className="ask__word">{source.code} now</span></p>
        <p className="ask__line"><span className="ask__word">and add</span><Figure label={"Amount you add every month, in " + source.code} value={monthly} onChange={setMonthly} /><span className="ask__word">every month</span></p>
        <p className="ask__line">
          <span className="ask__word">for</span>
          <span className="chips" role="group" aria-label="How long">
            {TERMS.map((option) => <button key={option.label} type="button" className="chip" aria-pressed={option.months === term.months} onClick={() => setTerm(option)}>{option.label}</button>)}
          </span>
        </p>
      </div>
      <div className="order estimate">
        <p className="order__label">You would earn about</p>
        <p className="order__big estimate__gain" aria-live="polite">{money(last.interest)}</p>
        <p className="order__label">in interest by {month("long")}</p>
        <div className="bars" aria-hidden="true">
          {sampled(steps, MOST_BARS).map((step) => (
            <span key={step.month} className="bars__bar" style={{ height: (total > 0 ? (step.paidIn + step.interest) / total * 100 : 0) + "%" }}>
              <span className="bars__gain" style={{ flexGrow: step.interest }} />
              <span className="bars__in" style={{ flexGrow: step.paidIn }} />
            </span>
          ))}
        </div>
        <p className="bars__ends"><span>Today</span><span>{month("short")}</span></p>
        <dl className="estimate__rows">
          <div><dt><i className="dot dot--in" />Your own money</dt><dd>{money(last.paidIn)}</dd></div>
          {added > 0 && <p>{money(first)} now, plus {money(added)} × {term.months} months</p>}
          <div><dt><i className="dot dot--gain" />Interest you earn</dt><dd>+{money(last.interest)}</dd></div>
          <div className="estimate__total"><dt>What you would have</dt><dd>{money(total)}</dd></div>
        </dl>
      </div>
      {onDeposit && deposit && <button className="cta" type="button" onClick={() => onDeposit(deposit)}>Deposit {deposit} {source.code} now</button>}
      <p className="hint hint--center">
        Uses {formatPercent(rate, locale())} a year, {target ? "the rate " + where + " aims for" : "today's rate at " + where}. Rates move, so the real amount will differ, and you can lose money.
        {added > 0 ? " You make each monthly deposit yourself." : ""}
      </p>
    </Sheet>
  );
}
