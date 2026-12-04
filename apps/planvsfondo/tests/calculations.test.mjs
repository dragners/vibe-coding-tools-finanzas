import assert from "node:assert/strict";
import { test } from "node:test";
import {
  contributionLimits,
  contributionTaxSaving,
  fvAnnuity,
  liquidation,
  pensionNetIncome,
  REGIONS,
  simulateWithdrawals,
} from "../src/calculations.ts";

const region = "Cataluña";
const close = (actual, expected) => assert.ok(
  Math.abs(actual - expected) < 0.0001,
  `Expected ${expected}, got ${actual}`,
);

test("calculates contributions made at the end of each year", () => {
  close(fvAnnuity(1000, 0.10, 3), 3310);
  close(fvAnnuity(1000, 0, 3), 3000);
  close(fvAnnuity(1000, 0.10, 0), 0);
});

test("applies both sides of a bracket when calculating contribution savings", () => {
  // €40,500 salary gives a €35,867.50 general base. The state rate drops at €35,200.
  close(contributionTaxSaving(40500, 1500, region, "individual"), 667.5 * 0.375 + 832.5 * 0.34);
  close(contributionTaxSaving(40500, 10000, region, "individual"), contributionTaxSaving(40500, 1500, region, "individual"));
  assert.deepEqual(contributionLimits, { individual: 1500, selfEmployed: 5750, employment: 10000 });
  close(contributionTaxSaving(15000, 5750, region, "selfEmployed"), contributionTaxSaving(15000, 4500, region, "selfEmployed"));
  assert.ok(contributionTaxSaving(15000, 4500, region, "selfEmployed") > contributionTaxSaving(15000, 4000, region, "selfEmployed"));
  close(contributionTaxSaving(0, 1500, region, "individual"), 0);
  close(contributionTaxSaving(17094, 1500, region, "individual"), 0);
});

test("uses 2026 Valencian and Extremaduran brackets", () => {
  close(contributionTaxSaving(14000, 1500, "Comunidad Valenciana", "selfEmployed"), 1500 * (0.12 + 0.117));
  close(contributionTaxSaving(12000, 1500, "Extremadura", "selfEmployed"), 1500 * (0.095 + 0.0775));
});

test("uses the retirement allowance and applies the savings scale to gains", () => {
  close(pensionNetIncome(22000, region), 19059.25);
  close(liquidation(4000, 0, 0, 0, region).totalTax, 0);
  close(liquidation(0, 20000, 10000, 0, region).totalTax, 1980 - 1287);
  close(liquidation(0, 500000, 100000, 22000, region).totalTax, 101880);
  for (const community of REGIONS) {
    const pensionNet = pensionNetIncome(22000, community);
    assert.ok(pensionNet > 0 && pensionNet < 22000, community);
  }
});

const baseline = { startPlan: 0, fundContribution: 1000, contributionYears: 3, pension: 22000, targetNet: 1000, rate: 0.10, region };

test("sells the oldest fund units first and displays the actual first year's gross", () => {
  const oldestGainFraction = 1 - 1 / 1.331;
  const fund = simulateWithdrawals(baseline);
  close(fund.first.fundGross, 1000 / (1 - 0.19 * oldestGainFraction));
  close(fund.first.totalNet, 1000);

  const exhausted = simulateWithdrawals({ ...baseline, contributionYears: 1, targetNet: 35000 });
  close(exhausted.first.fundGross, 1100);
  close(exhausted.totalNet, 1081);
  close(exhausted.remainingCapital, 0);

  const empty = simulateWithdrawals({ ...baseline, contributionYears: 0 });
  assert.equal(empty.months, 0);
  assert.equal(empty.first.totalNet, 0);
});

test("combined withdrawals conserve both balances and show capital at the 35-year limit", () => {
  const startPlan = fvAnnuity(3000, baseline.rate, baseline.contributionYears);
  const combined = simulateWithdrawals({ ...baseline, startPlan });
  close(combined.first.planGross, combined.first.fundGross * 3);
  close(combined.first.totalNet, 1000);
  close(combined.totalNet, combined.planNet + combined.reinvNet);
  close(combined.totalTax, combined.planTax + combined.reinvTax);

  const capped = simulateWithdrawals({ ...baseline, rate: 0, contributionYears: 60, pension: 0 });
  assert.equal(capped.months, 420);
  close(capped.totalNet, 35000);
  close(capped.remainingCapital, 25000);
});
