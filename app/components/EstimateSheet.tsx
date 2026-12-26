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

  const steps = project(amountOf(start), amountOf(monthly), rate, term.months);
  const last = steps[steps.length - 1];
  const total = last.paidIn + last.interest;
  const money = (value: number) => formatEarned(value, source, locale());
  const by = new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric" }).format(new Date(new Date().setMonth(new Date().getMonth() + term.months)));
  const deposit = parseAmount(start);

  return (
    <Sheet onClose={onClose} labelledBy="estimate-title" className="review">
      <SheetHead id="estimate-title" title="Estimate earnings" onClose={onClose} />
      <p className="ask ask--sheet">
        <span className="ask__line"><span className="ask__word">I start with</span><Figure label={"Starting amount in " + source.code} value={start} onChange={setStart} /><span className="ask__word">{source.code}</span></span>
        <span className="ask__line"><span className="ask__word">and add</span><Figure label={"Amount added every month in " + source.code} value={monthly} onChange={setMonthly} /><span className="ask__word">a month</span></span>
      </p>
      <div className="order estimate">
        <p className="order__label">At {formatPercent(rate, locale())} a year, by {by} you could have</p>
        <p className="order__big" aria-live="polite">{money(total)}</p>
        <div className="bars" aria-hidden="true">
          {sampled(steps, MOST_BARS).map((step) => (
            <span key={step.month} className="bars__bar" style={{ height: (total > 0 ? (step.paidIn + step.interest) / total * 100 : 0) + "%" }}>
              <span className="bars__gain" style={{ flexGrow: step.interest }} />
              <span className="bars__in" style={{ flexGrow: step.paidIn }} />
            </span>
          ))}
        </div>
        <p className="estimate__split">
          <span><i className="dot dot--in" />{money(last.paidIn)} you put in</span>
          <span><i className="dot dot--gain" />{money(last.interest)} earned</span>
        </p>
      </div>
      <div className="chips estimate__terms" role="group" aria-label="How long">
        {TERMS.map((option) => <button key={option.label} type="button" className="chip" aria-pressed={option === term} onClick={() => setTerm(option)}>{option.label}</button>)}
      </div>
      {onDeposit && deposit && <button className="cta" type="button" onClick={() => onDeposit(deposit)}>Deposit {deposit} {source.code}</button>}
      <p className="hint hint--center">An estimate at {target ? "the manager's target rate" : "today's rate"} for {where}, added up monthly. Rates change daily and you can lose money.</p>
    </Sheet>
  );
}
