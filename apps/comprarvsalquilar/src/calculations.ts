import { calcPurchaseTax, calcSavingsTax } from "./taxes.ts";
import type { HomeType, Region } from "./taxes.ts";

type SimParams = {
  homePrice: number;
  downPaymentPct: number;
  homeType: HomeType;
  ccaa: Region;
  fiscalValue: number;
  appreciationPct: number;
  sellingCostPct: number;
  tinPct: number;
  termYears: number;
  ibiPct: number;
  maintenancePct: number;
  communityMonthly: number;
  insuranceAnnual: number;
  notaryCostPct: number;
  monthlyRent: number;
  rentIncreasePct: number;
  msciReturnPct: number;
  reinvestmentExemption: boolean;
};

type YearData = {
  year: number;
  // Buy scenario
  homeValue: number;
  remainingMortgage: number;
  totalInterestPaid: number;
  totalOwnershipCosts: number; // IBI + maintenance + community + insurance
  // Exit: sell
  salePrice: number;
  sellingCosts: number;
  buyTax: number;
  fullReinvestment: boolean;
  buyerPortfolio: number;
  netWorthBuy: number;
  // Rent scenario
  currentMonthlyRent: number;
  totalRentPaid: number;
  portfolioValue: number;
  capitalGainsTaxRent: number;
  netPortfolioAfterTax: number;
  // Comparison
  buyAdvantage: number;
  // Monthly costs at this year
  monthlyBuyCost: number;
};

export function monthlyPayment(principal: number, rate: number, months: number) {
  if (months <= 0 || principal <= 0) return 0;
  if (rate === 0) return principal / months;
  return principal * rate / -Math.expm1(-months * Math.log1p(rate));
}

export function simulate({
  homePrice, fiscalValue, downPaymentPct, homeType, ccaa, appreciationPct, sellingCostPct,
  tinPct, termYears, ibiPct, maintenancePct, communityMonthly, insuranceAnnual,
  notaryCostPct, monthlyRent, rentIncreasePct, msciReturnPct, reinvestmentExemption,
}: SimParams): YearData[] {
  const downPayment = homePrice * downPaymentPct / 100;
  const monthlyRate = tinPct / 1200;
  const monthlyMortgage = monthlyPayment(homePrice - downPayment, monthlyRate, termYears * 12);
  const investmentGrowth = Math.pow(1 + msciReturnPct / 100, 1 / 12);
  const purchaseTax = calcPurchaseTax(homePrice, homeType, ccaa, fiscalValue).total;
  const notaryCost = homePrice * notaryCostPct / 100;
  const acquisitionValue = homePrice + purchaseTax + notaryCost;

  let currentBalance = homePrice - downPayment;
  let renterFund = downPayment + purchaseTax + notaryCost;
  let renterInvested = renterFund;
  let buyerFund = 0;
  let buyerInvested = 0;
  let totalRentPaid = 0;
  let totalInterestPaid = 0;
  let totalOwnershipCosts = 0;
  let homeValue = homePrice;
  const results: YearData[] = [];

  for (let year = 1; year <= termYears; year++) {
    const monthlyOwnership = homeValue * (ibiPct + maintenancePct) / 1200 + communityMonthly + insuranceAnnual / 12;
    const currentMonthlyRent = monthlyRent * Math.pow(1 + rentIncreasePct / 100, year - 1);
    const monthlyBuyCost = monthlyMortgage + monthlyOwnership;
    const renterSaving = Math.max(0, monthlyBuyCost - currentMonthlyRent);
    const buyerSaving = Math.max(0, currentMonthlyRent - monthlyBuyCost);

    for (let month = 1; month <= 12; month++) {
      const interest = currentBalance * monthlyRate;
      currentBalance = year === termYears && month === 12 ? 0 : Math.max(0, currentBalance + interest - monthlyMortgage);
      totalInterestPaid += interest;
      totalOwnershipCosts += monthlyOwnership;
      totalRentPaid += currentMonthlyRent;
      renterFund = renterFund * investmentGrowth + renterSaving;
      buyerFund = buyerFund * investmentGrowth + buyerSaving;
      renterInvested += renterSaving;
      buyerInvested += buyerSaving;
    }
    homeValue *= 1 + appreciationPct / 100;

    const sellingCosts = homeValue * sellingCostPct / 100;
    const saleValue = homeValue - sellingCosts;
    const homeGain = saleValue - acquisitionValue;
    const fullReinvestment = reinvestmentExemption && year >= 3 && homeGain > 0;
    const taxableHomeGain = fullReinvestment ? 0 : homeGain;
    // The two gains in the buying scenario are realized in the same tax year.
    const buyTax = calcSavingsTax(taxableHomeGain + buyerFund - buyerInvested, ccaa.id);
    const capitalGainsTaxRent = calcSavingsTax(renterFund - renterInvested, ccaa.id);
    const netWorthBuy = saleValue - currentBalance + buyerFund - buyTax;
    const netPortfolioAfterTax = renterFund - capitalGainsTaxRent;

    results.push({
      year,
      homeValue,
      remainingMortgage: currentBalance,
      totalInterestPaid,
      totalOwnershipCosts,
      salePrice: homeValue,
      sellingCosts,
      buyTax,
      fullReinvestment,
      buyerPortfolio: buyerFund,
      netWorthBuy,
      currentMonthlyRent,
      totalRentPaid,
      portfolioValue: renterFund,
      capitalGainsTaxRent,
      netPortfolioAfterTax,
      buyAdvantage: netWorthBuy - netPortfolioAfterTax,
      monthlyBuyCost,
    });
  }

  return results;
}
