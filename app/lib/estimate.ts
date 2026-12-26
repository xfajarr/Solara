export type EstimateStep = { month: number; paidIn: number; interest: number };

export function project(start: number, monthly: number, yearlyPercent: number, months: number): EstimateStep[] {
  const growth = (1 + yearlyPercent / 100) ** (1 / 12);
  const steps: EstimateStep[] = [];
  let balance = start;
  let paidIn = start;
  for (let month = 1; month <= months; month++) {
    balance = balance * growth + monthly;
    paidIn += monthly;
    steps.push({ month, paidIn, interest: balance - paidIn });
  }
  return steps;
}

export function sampled(steps: EstimateStep[], most: number): EstimateStep[] {
  const stride = Math.ceil(steps.length / most);
  return steps.filter((step) => step.month % stride === 0);
}
