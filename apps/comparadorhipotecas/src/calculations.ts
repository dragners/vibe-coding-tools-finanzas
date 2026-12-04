type LinkedProduct = { enabled: boolean; bonifPct: number; annualCost: number };

export function monthlyPayment(principal: number, rate: number, months: number) {
  if (months <= 0 || principal <= 0) return 0;
  if (rate === 0) return principal / months;
  return principal * rate / -Math.expm1(-months * Math.log1p(rate));
}

function annualEquivalentRate(netAdvance: number, monthlyOutflow: number, months: number) {
  if (netAdvance <= 0 || months <= 0 || monthlyOutflow <= 0) return null;
  if (monthlyOutflow <= netAdvance / months) return 0;
  let lower = 0;
  // At this upper bound the payment for any finite term exceeds the outflow.
  let upper = monthlyOutflow / netAdvance;
  for (let i = 0; i < 80; i++) {
    const rate = lower + (upper - lower) / 2;
    if (monthlyPayment(netAdvance, rate, months) > monthlyOutflow) upper = rate;
    else lower = rate;
  }
  return Math.expm1(12 * Math.log1p((lower + upper) / 2));
}

export function calculateMortgageOffer(principal: number, months: number, tinPct: number, upfrontCost: number, products: LinkedProduct[]) {
  const hasLoan = principal > 0 && months > 0;
  const activeProducts = hasLoan ? products.filter(product => product.enabled) : [];
  const fees = hasLoan ? upfrontCost : 0;
  const annualProducts = activeProducts.reduce((sum, product) => sum + product.annualCost, 0);
  const tinBonifPct = Math.max(0, tinPct - activeProducts.reduce((sum, product) => sum + product.bonifPct, 0));
  const monthlyNo = monthlyPayment(principal, tinPct / 1200, months);
  const monthlyYes = monthlyPayment(principal, tinBonifPct / 1200, months);
  const monthlyProducts = annualProducts / 12;
  const totalNo = monthlyNo * months + fees;
  const totalYesNoProd = monthlyYes * months + fees;
  return {
    tinBasePct: tinPct,
    tinBonifPct,
    monthlyNo,
    monthlyYes,
    annualProducts,
    annualTotal: (monthlyYes + monthlyProducts) * 12,
    taeNo: annualEquivalentRate(principal - fees, monthlyNo, months),
    taeYes: annualEquivalentRate(principal - fees, monthlyYes + monthlyProducts, months),
    totalNo,
    totalYesNoProd,
    totalYesWithProd: totalYesNoProd + monthlyProducts * months,
    interestNo: hasLoan ? Math.max(0, monthlyNo * months - principal) : 0,
    interestYes: hasLoan ? Math.max(0, monthlyYes * months - principal) : 0,
  };
}
