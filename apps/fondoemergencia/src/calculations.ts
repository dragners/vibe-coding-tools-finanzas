export type HouseholdType = 'solo' | 'familia';
export type EmploymentStatus =
  | 'funcionario'
  | 'cuenta_ajena_con_paro'
  | 'cuenta_ajena_sin_paro'
  | 'autonomo_sin_paro';

const BASE_MONTHS: Record<EmploymentStatus, number> = {
  funcionario: 3,
  cuenta_ajena_con_paro: 5,
  cuenta_ajena_sin_paro: 7,
  autonomo_sin_paro: 9,
};

export function computeRecommendedMonths({
  employmentStatuses,
  unemploymentBenefitMonthsByWorker,
  householdType,
  dependents,
  incomeSources,
  housingCost,
  loansCost,
  totalEssential,
}: {
  employmentStatuses: EmploymentStatus[];
  unemploymentBenefitMonthsByWorker: number[];
  householdType: HouseholdType;
  dependents: number;
  incomeSources: number;
  housingCost: number;
  loansCost: number;
  totalEssential: number;
}) {
  // Profile adjustments are a planning heuristic. The general benchmark is 3–6 months.
  const workerMonths = Array.from({ length: Math.max(1, incomeSources) }, (_, index) => {
    const status = employmentStatuses[index] ?? 'autonomo_sin_paro';
    if (status !== 'cuenta_ajena_con_paro') return BASE_MONTHS[status];
    const coverage = unemploymentBenefitMonthsByWorker[index] ?? 12;
    if (coverage === 0) return BASE_MONTHS.cuenta_ajena_sin_paro;
    if (coverage <= 4) return BASE_MONTHS[status] + 1;
    return BASE_MONTHS[status] - (coverage >= 12 ? 1 : 0);
  });
  const base = workerMonths.reduce((sum, months) => sum + months, 0) / workerMonths.length;
  const householdAdjustment = householdType === 'familia' && incomeSources === 1 ? 1 : 0;
  const incomeAdjustment = incomeSources >= 2 ? -1 : 0;
  const dependentAdjustment = Number(dependents >= 1) + Number(dependents >= 3);
  const debtAdjustment = totalEssential > 0 && (housingCost + loansCost) / totalEssential >= 0.45 ? 1 : 0;
  return Math.max(3, Math.round(base + householdAdjustment + incomeAdjustment + dependentAdjustment + debtAdjustment));
}

export function emergencyFundTarget(monthlyEssentials: number, months: number) {
  return monthlyEssentials * months;
}
