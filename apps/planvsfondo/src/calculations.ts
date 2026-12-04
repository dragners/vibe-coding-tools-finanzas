// 2026 tax rules are held constant throughout the projection.
// State: https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764
// Regions: https://www.hacienda.gob.es/es-ES/Areas%20Tematicas/Financiacion%20Autonomica/Paginas/Tributacion-Autonomica-2026.aspx

export const REGIONS = [
  "Andalucía",
  "Aragón",
  "Asturias",
  "Islas Baleares",
  "Canarias",
  "Cantabria",
  "Cataluña",
  "Castilla-La Mancha",
  "Castilla y León",
  "Comunidad de Madrid",
  "Comunidad Valenciana",
  "Extremadura",
  "Galicia",
  "La Rioja",
  "Región de Murcia",
] as const;
export type RegionKey = typeof REGIONS[number];
type ScaleSegment = { upTo: number; rate: number };
const SAVINGS_SCALE: ScaleSegment[] = [
  { upTo: 6000, rate: 0.19 },
  { upTo: 50000, rate: 0.21 },
  { upTo: 200000, rate: 0.23 },
  { upTo: 300000, rate: 0.27 },
  { upTo: Infinity, rate: 0.30 },
];
const GENERAL_STATE_SCALE_2026: ScaleSegment[] = [
  { upTo: 12450, rate: 0.095 },
  { upTo: 20200, rate: 0.12 },
  { upTo: 35200, rate: 0.15 },
  { upTo: 60000, rate: 0.185 },
  { upTo: 300000, rate: 0.225 },
  { upTo: Infinity, rate: 0.245 },
];
const ANDALUCIA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 13000, rate: 0.095 },
  { upTo: 21100, rate: 0.12 },
  { upTo: 35200, rate: 0.15 },
  { upTo: 60000, rate: 0.185 },
  { upTo: Infinity, rate: 0.225 },
];
const ARAGON_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 13072.5, rate: 0.095 },
  { upTo: 21210, rate: 0.12 },
  { upTo: 36960, rate: 0.15 },
  { upTo: 52500, rate: 0.185 },
  { upTo: 60000, rate: 0.205 },
  { upTo: 80000, rate: 0.23 },
  { upTo: 90000, rate: 0.24 },
  { upTo: 130000, rate: 0.25 },
  { upTo: Infinity, rate: 0.255 },
];
const ASTURIAS_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12450, rate: 0.09 },
  { upTo: 17707.2, rate: 0.12 },
  { upTo: 33007.2, rate: 0.14 },
  { upTo: 53407.2, rate: 0.192 },
  { upTo: 70000, rate: 0.215 },
  { upTo: 90000, rate: 0.225 },
  { upTo: 175000, rate: 0.25 },
  { upTo: Infinity, rate: 0.26 },
];
const BALEARES_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 10000, rate: 0.09 },
  { upTo: 18000, rate: 0.1125 },
  { upTo: 30000, rate: 0.1425 },
  { upTo: 48000, rate: 0.175 },
  { upTo: 70000, rate: 0.19 },
  { upTo: 90000, rate: 0.2175 },
  { upTo: 120000, rate: 0.2275 },
  { upTo: 175000, rate: 0.2375 },
  { upTo: Infinity, rate: 0.2475 },
];
const CANARIAS_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 13748, rate: 0.09 },
  { upTo: 19422, rate: 0.115 },
  { upTo: 35924, rate: 0.14 },
  { upTo: 57566, rate: 0.185 },
  { upTo: 93268, rate: 0.235 },
  { upTo: 123745, rate: 0.25 },
  { upTo: Infinity, rate: 0.26 },
];
const CANTABRIA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 13000, rate: 0.085 },
  { upTo: 21000, rate: 0.11 },
  { upTo: 35200, rate: 0.145 },
  { upTo: 60000, rate: 0.18 },
  { upTo: 90000, rate: 0.225 },
  { upTo: Infinity, rate: 0.245 },
];
const CASTILLA_LA_MANCHA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12450, rate: 0.095 },
  { upTo: 20200, rate: 0.12 },
  { upTo: 35200, rate: 0.15 },
  { upTo: 60000, rate: 0.185 },
  { upTo: Infinity, rate: 0.225 },
];
const CASTILLA_Y_LEON_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12450, rate: 0.09 },
  { upTo: 20200, rate: 0.12 },
  { upTo: 35200, rate: 0.14 },
  { upTo: 53407.2, rate: 0.185 },
  { upTo: Infinity, rate: 0.215 },
];
const CATALONIA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12500, rate: 0.095 },
  { upTo: 22000, rate: 0.125 },
  { upTo: 33000, rate: 0.16 },
  { upTo: 53000, rate: 0.19 },
  { upTo: 90000, rate: 0.215 },
  { upTo: 120000, rate: 0.235 },
  { upTo: 175000, rate: 0.245 },
  { upTo: Infinity, rate: 0.255 },
];
const MADRID_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 13362.22, rate: 0.085 },
  { upTo: 19004.63, rate: 0.107 },
  { upTo: 35425.68, rate: 0.128 },
  { upTo: 57320.4, rate: 0.174 },
  { upTo: Infinity, rate: 0.205 },
];
const VALENCIANA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12000, rate: 0.088 },
  { upTo: 22000, rate: 0.117 },
  { upTo: 32000, rate: 0.146 },
  { upTo: 42000, rate: 0.17 },
  { upTo: 52000, rate: 0.194 },
  { upTo: 62000, rate: 0.219 },
  { upTo: 72000, rate: 0.244 },
  { upTo: 100000, rate: 0.261 },
  { upTo: 150000, rate: 0.2735 },
  { upTo: 200000, rate: 0.2835 },
  { upTo: Infinity, rate: 0.2935 },
];
const EXTREMADURA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12450, rate: 0.0775 },
  { upTo: 20200, rate: 0.0975 },
  { upTo: 24200, rate: 0.16 },
  { upTo: 35200, rate: 0.175 },
  { upTo: 60000, rate: 0.21 },
  { upTo: 80200, rate: 0.235 },
  { upTo: 99200, rate: 0.24 },
  { upTo: 120200, rate: 0.245 },
  { upTo: Infinity, rate: 0.25 },
];
const GALICIA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12985.35, rate: 0.09 },
  { upTo: 21068.6, rate: 0.1165 },
  { upTo: 35200, rate: 0.149 },
  { upTo: 60000, rate: 0.184 },
  { upTo: Infinity, rate: 0.225 },
];
const LA_RIOJA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12450, rate: 0.08 },
  { upTo: 20200, rate: 0.106 },
  { upTo: 35200, rate: 0.136 },
  { upTo: 40000, rate: 0.178 },
  { upTo: 50000, rate: 0.185 },
  { upTo: 60000, rate: 0.19 },
  { upTo: 120000, rate: 0.245 },
  { upTo: Infinity, rate: 0.27 },
];
const MURCIA_AUTON_SCALE_2026: ScaleSegment[] = [
  { upTo: 12450, rate: 0.095 },
  { upTo: 20200, rate: 0.112 },
  { upTo: 34000, rate: 0.133 },
  { upTo: 60000, rate: 0.179 },
  { upTo: Infinity, rate: 0.225 },
];
const AUTON_SCALES_2026: Record<RegionKey, ScaleSegment[]> = {
  "Andalucía": ANDALUCIA_AUTON_SCALE_2026,
  "Aragón": ARAGON_AUTON_SCALE_2026,
  "Asturias": ASTURIAS_AUTON_SCALE_2026,
  "Islas Baleares": BALEARES_AUTON_SCALE_2026,
  "Canarias": CANARIAS_AUTON_SCALE_2026,
  "Cantabria": CANTABRIA_AUTON_SCALE_2026,
  "Cataluña": CATALONIA_AUTON_SCALE_2026,
  "Castilla-La Mancha": CASTILLA_LA_MANCHA_AUTON_SCALE_2026,
  "Castilla y León": CASTILLA_Y_LEON_AUTON_SCALE_2026,
  "Comunidad de Madrid": MADRID_AUTON_SCALE_2026,
  "Comunidad Valenciana": VALENCIANA_AUTON_SCALE_2026,
  "Extremadura": EXTREMADURA_AUTON_SCALE_2026,
  "Galicia": GALICIA_AUTON_SCALE_2026,
  "La Rioja": LA_RIOJA_AUTON_SCALE_2026,
  "Región de Murcia": MURCIA_AUTON_SCALE_2026,
};

const STATE_MINIMUM = { adult: 5550, over65: 6700, over75: 8100 };
const REGIONAL_MINIMA: Partial<Record<RegionKey, typeof STATE_MINIMUM>> = {
  "Andalucía": { adult: 5790, over65: 6990, over75: 8450 },
  "Asturias": { adult: 6105, over65: 7370, over75: 8910 },
  "Islas Baleares": { adult: 5550, over65: 7370, over75: 8910 },
  "Canarias": { adult: 5606, over65: 6768, over75: 8182 },
  "Galicia": { adult: 5789, over65: 6988, over75: 8448 },
  "Comunidad de Madrid": { adult: 5956.65, over65: 7190.91, over75: 8693.49 },
  "Comunidad Valenciana": { adult: 6105, over65: 7370, over75: 8910 },
};

function taxFromScale(base: number, scale: ScaleSegment[]) {
  let tax = 0;
  let lower = 0;
  for (const { upTo, rate } of scale) {
    if (base <= lower) break;
    tax += (Math.min(base, upTo) - lower) * rate;
    lower = upTo;
  }
  return tax;
}

function taxLiability(generalBase: number, savingsBase: number, region: RegionKey, age: number) {
  const ageBand = age > 75 ? "over75" : age > 65 ? "over65" : "adult";
  const stateMinimum = STATE_MINIMUM[ageBand];
  const regionalMinimum = (REGIONAL_MINIMA[region] ?? STATE_MINIMUM)[ageBand];
  const regionalScale = AUTON_SCALES_2026[region];
  const generalTax =
    taxFromScale(generalBase, GENERAL_STATE_SCALE_2026) -
    taxFromScale(Math.min(generalBase, stateMinimum), GENERAL_STATE_SCALE_2026) +
    taxFromScale(generalBase, regionalScale) -
    taxFromScale(Math.min(generalBase, regionalMinimum), regionalScale);
  // The combined savings scale is split equally between the state and the region.
  const savingsTax = taxFromScale(savingsBase, SAVINGS_SCALE) -
    taxFromScale(Math.min(savingsBase, Math.max(0, stateMinimum - generalBase)), SAVINGS_SCALE) / 2 -
    taxFromScale(Math.min(savingsBase, Math.max(0, regionalMinimum - generalBase)), SAVINGS_SCALE) / 2;
  return generalTax + savingsTax;
}

function employmentBase(gross: number, socialSecurity: number, otherIncome = 0) {
  const netBeforeAllowance = Math.max(0, gross - socialSecurity);
  const netIncome = Math.max(0, netBeforeAllowance - 2000);
  let reduction = 0;
  if (otherIncome <= 6500) {
    if (netBeforeAllowance <= 14852) reduction = 7302;
    else if (netBeforeAllowance <= 17673.52) reduction = 7302 - 1.75 * (netBeforeAllowance - 14852);
    else if (netBeforeAllowance < 19747.5) reduction = 2364.34 - 1.14 * (netBeforeAllowance - 17673.52);
  }
  return { netIncome, base: Math.max(0, netIncome - Math.max(0, reduction)) };
}

function employeeSocialSecurity(salary: number) {
  // Permanent contract, remuneration spread evenly over 12 contribution periods.
  // https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296
  const monthly = salary / 12;
  return 12 * (
    Math.min(monthly, 5101.20) * 0.065 +
    Math.max(0, Math.min(monthly, 5611.32) - 5101.20) * 0.0019 +
    Math.max(0, Math.min(monthly, 7651.80) - 5611.32) * 0.0021 +
    Math.max(0, monthly - 7651.80) * 0.0024
  );
}

export const contributionLimits = { individual: 1500, selfEmployed: 5750, employment: 10000 };
export type PlanType = keyof typeof contributionLimits;

export function contributionTaxSaving(income: number, contribution: number, region: RegionKey, planType: PlanType) {
  const selfEmployed = planType === "selfEmployed";
  const { netIncome, base } = selfEmployed
    ? { netIncome: income, base: income }
    : employmentBase(income, employeeSocialSecurity(income));
  const reduction = Math.min(contribution, contributionLimits[planType], netIncome * 0.30, base);
  const earnedIncomeDeduction = selfEmployed ? 0 : Math.max(0, 590.89 - 0.2 * Math.max(0, income - 17094));
  const taxBefore = Math.max(0, taxLiability(base, 0, region, 64) - earnedIncomeDeduction);
  const taxAfter = Math.max(0, taxLiability(base - reduction, 0, region, 64) - earnedIncomeDeduction);
  return taxBefore - taxAfter;
}

export function fvAnnuity(payment: number, rate: number, years: number) {
  if (rate === 0) return payment * years;
  return payment * Math.expm1(years * Math.log1p(rate)) / rate;
}

export const WITHDRAWALS = [10000, 15000, 20000, 25000, 35000] as const;
const MAX_WITHDRAWAL_YEARS = 35;
const RETIREMENT_AGE = 67;

function retirementTax(workIncome: number, fundGain: number, region: RegionKey, age: number) {
  const { base } = employmentBase(workIncome, 0, fundGain);
  return taxLiability(base, fundGain, region, age);
}

export function pensionNetIncome(pension: number, region: RegionKey) {
  return pension - retirementTax(pension, 0, region, RETIREMENT_AGE);
}

function withdrawalAmounts(planGross: number, fundGross: number, fundGain: number, pension: number, region: RegionKey, age: number, pensionTax: number) {
  const planTax = retirementTax(pension + planGross, 0, region, age) - pensionTax;
  const totalTax = retirementTax(pension + planGross, fundGain, region, age) - pensionTax;
  const fundTax = totalTax - planTax;
  return {
    planGross, fundGross, planTax, fundTax, totalTax,
    planNet: planGross - planTax,
    fundNet: fundGross - fundTax,
    totalNet: planGross + fundGross - totalTax,
  };
}

export function liquidation(planValue: number, fundValue: number, fundCost: number, pension: number, region: RegionKey) {
  return withdrawalAmounts(planValue, fundValue, Math.max(0, fundValue - fundCost), pension, region, RETIREMENT_AGE,
    retirementTax(pension, 0, region, RETIREMENT_AGE));
}

type FundLot = { units: number; purchasePrice: number };

function fundSale(lots: FundLot[], units: number, price: number, execute = false) {
  let gain = 0;
  for (const lot of lots) {
    if (units <= 0) break;
    const sold = Math.min(units, lot.units);
    gain += sold * (price - lot.purchasePrice);
    units -= sold;
    if (execute) lot.units -= sold;
  }
  return gain;
}

function bisect(low: number, high: number, meetsTarget: (value: number) => boolean) {
  for (let i = 0; i < 55; i++) {
    const mid = low + (high - low) / 2;
    if (meetsTarget(mid)) high = mid;
    else low = mid;
  }
  return { low, high };
}

export function simulateWithdrawals(params: {
  startPlan: number;
  fundContribution: number;
  contributionYears: number;
  pension: number;
  targetNet: number;
  rate: number;
  region: RegionKey;
}) {
  const { startPlan, fundContribution, contributionYears, pension, targetNet, rate, region } = params;
  let planValue = startPlan;
  let price = 1;
  const lots: FundLot[] = [];
  let units = 0;
  for (let year = 0; year < contributionYears; year++) {
    price *= 1 + rate;
    if (fundContribution > 0) {
      const purchased = fundContribution / price;
      lots.push({ purchasePrice: price, units: purchased });
      units += purchased;
    }
  }

  let totalNet = 0;
  let totalTax = 0;
  let planNet = 0;
  let planTax = 0;
  let reinvNet = 0;
  let reinvTax = 0;
  let yearsCovered = 0;
  let first = withdrawalAmounts(0, 0, 0, pension, region, RETIREMENT_AGE, retirementTax(pension, 0, region, RETIREMENT_AGE));

  for (let year = 0; year < MAX_WITHDRAWAL_YEARS; year++) {
    price *= 1 + rate;
    planValue *= 1 + rate;
    const fundValue = units * price;
    const available = planValue + fundValue;
    if (available < 1e-6) break;
    const age = RETIREMENT_AGE + year;
    const pensionTax = retirementTax(pension, 0, region, age);
    const planShare = planValue / available;
    const fundShare = fundValue / available;
    const gainFor = (gross: number) => fundSale(lots, gross * fundShare / price, price);
    const quote = (gross: number) => withdrawalAmounts(
      gross * planShare, gross * fundShare, gainFor(gross), pension, region, age, pensionTax,
    );
    const meetsTarget = (gross: number) => quote(gross).totalNet >= targetNet;

    // Above €6,500 of other income the employment reduction can disappear.
    // Search the lower segment first because net proceeds can drop at that boundary.
    const allGain = gainFor(available);
    const boundary = allGain > 6500 ? bisect(0, available, gross => gainFor(gross) > 6500).low : available;
    let gross = available;
    if (meetsTarget(boundary)) {
      gross = bisect(0, boundary, meetsTarget).high;
    } else if (meetsTarget(available)) {
      gross = bisect(boundary, available, meetsTarget).high;
    } else if (boundary < available && quote(boundary).totalNet > quote(available).totalNet) {
      gross = boundary;
    }
    const amounts = quote(gross);
    const unitsSold = Math.min(units, amounts.fundGross / price);
    fundSale(lots, unitsSold, price, true);
    units -= unitsSold;
    planValue -= amounts.planGross;
    if (year === 0) first = amounts;
    totalNet += amounts.totalNet;
    totalTax += amounts.totalTax;
    planNet += amounts.planNet;
    planTax += amounts.planTax;
    reinvNet += amounts.fundNet;
    reinvTax += amounts.fundTax;
    yearsCovered += Math.min(1, amounts.totalNet / targetNet);
  }

  const remainingCapital = planValue + units * price;
  return { months: Math.round(yearsCovered * 12), first, totalNet, totalTax, planNet, planTax, reinvNet, reinvTax, remainingCapital };
}
