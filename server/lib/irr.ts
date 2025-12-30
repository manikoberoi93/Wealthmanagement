// XIRR (Extended Internal Rate of Return) calculation
// Uses Newton-Raphson method with bisection fallback

interface CashflowEntry {
  date: Date;
  amount: number;
}

const MAX_ITERATIONS = 100;
const PRECISION = 1e-7;

function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return (date2.getTime() - date1.getTime()) / oneDay;
}

// Calculate NPV (Net Present Value) for a given rate
function npv(cashflows: CashflowEntry[], rate: number): number {
  const startDate = cashflows[0].date;
  return cashflows.reduce((sum, cf) => {
    const years = daysBetween(startDate, cf.date) / 365;
    return sum + cf.amount / Math.pow(1 + rate, years);
  }, 0);
}

// Calculate derivative of NPV for Newton-Raphson
function npvDerivative(cashflows: CashflowEntry[], rate: number): number {
  const startDate = cashflows[0].date;
  return cashflows.reduce((sum, cf) => {
    const years = daysBetween(startDate, cf.date) / 365;
    return sum - (years * cf.amount) / Math.pow(1 + rate, years + 1);
  }, 0);
}

// Newton-Raphson method
function newtonRaphson(cashflows: CashflowEntry[]): number | null {
  let rate = 0.1; // Initial guess of 10%

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const f = npv(cashflows, rate);
    const fPrime = npvDerivative(cashflows, rate);

    if (Math.abs(fPrime) < PRECISION) {
      // Derivative too small, can't continue
      break;
    }

    const newRate = rate - f / fPrime;

    if (Math.abs(newRate - rate) < PRECISION) {
      return newRate;
    }

    // Bound the rate to reasonable values
    if (newRate < -0.999) {
      rate = -0.999;
    } else if (newRate > 100) {
      rate = 100;
    } else {
      rate = newRate;
    }
  }

  return null;
}

// Bisection method as fallback
function bisection(cashflows: CashflowEntry[]): number | null {
  let low = -0.999;
  let high = 10;

  const npvLow = npv(cashflows, low);
  const npvHigh = npv(cashflows, high);

  // Check if solution exists in range
  if (npvLow * npvHigh > 0) {
    // Try wider range
    high = 100;
    if (npv(cashflows, low) * npv(cashflows, high) > 0) {
      return null; // No solution found
    }
  }

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const mid = (low + high) / 2;
    const npvMid = npv(cashflows, mid);

    if (Math.abs(npvMid) < PRECISION || Math.abs(high - low) < PRECISION) {
      return mid;
    }

    if (npvMid * npv(cashflows, low) < 0) {
      high = mid;
    } else {
      low = mid;
    }
  }

  return (low + high) / 2;
}

export function calculateXIRR(cashflows: CashflowEntry[]): number | null {
  if (cashflows.length < 2) return null;

  // Sort by date
  const sorted = [...cashflows].sort((a, b) => a.date.getTime() - b.date.getTime());

  // Check if we have both positive and negative cashflows
  const hasNegative = sorted.some(cf => cf.amount < 0);
  const hasPositive = sorted.some(cf => cf.amount > 0);

  if (!hasNegative || !hasPositive) {
    return null; // Can't calculate IRR without both inflows and outflows
  }

  // Try Newton-Raphson first
  let result = newtonRaphson(sorted);

  // Fall back to bisection if Newton-Raphson fails
  if (result === null || !isFinite(result)) {
    result = bisection(sorted);
  }

  // Convert to percentage and validate
  if (result !== null && isFinite(result) && result > -1 && result < 100) {
    return result * 100; // Return as percentage
  }

  return null;
}

// Calculate IRR for a single holding
export function calculateHoldingIRR(
  investedAmount: number,
  investDate: Date,
  currentValue: number,
  currentDate: Date = new Date(),
  additionalCashflows: { date: Date; amount: number }[] = []
): number | null {
  const cashflows: CashflowEntry[] = [
    { date: investDate, amount: -investedAmount }, // Initial investment (negative)
    ...additionalCashflows.map(cf => ({
      date: cf.date,
      amount: cf.amount,
    })),
    { date: currentDate, amount: currentValue }, // Current value (positive)
  ];

  return calculateXIRR(cashflows);
}

// Calculate portfolio IRR
export function calculatePortfolioIRR(
  holdings: { investedAmount: number; investDate: Date }[],
  currentTotalValue: number,
  currentDate: Date = new Date()
): number | null {
  if (holdings.length === 0) return null;

  const cashflows: CashflowEntry[] = [
    ...holdings.map(h => ({
      date: h.investDate,
      amount: -h.investedAmount,
    })),
    { date: currentDate, amount: currentTotalValue },
  ];

  return calculateXIRR(cashflows);
}
