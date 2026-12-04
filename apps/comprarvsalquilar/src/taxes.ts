export type HomeType = 'used' | 'new';

// 2026 ordinary rates for a private purchase of one unprotected home.
// Ministry comparison: https://www.hacienda.gob.es/SGFAL/FinanciacionTerritorial/Autonomica/Capitulo-I-Tributacion-Autonomica-2026.pdf

type CcaaData = {
  id: string;
  name: { es: string; en: string };
  itpPct: number;       // ITP for used homes (% of home price)
  ajdPct: number;       // AJD for new homes (% of home price, on deed)
  newHomeTaxPct: number; // Standard IVA, IGIC or IPSI
  newHomeTaxLabel: string;
  avgIbiPct: number;    // Average effective IBI as % of market value (tipo × cadastral/market ratio)
};

// avgIbiPct: approximate effective IBI on market value per CCAA.
// Actual IBI = tipo impositivo × valor catastral. Cadastral values are typically
// 40-60% of market value and vary by municipality and last cadastral revision.
// These averages are estimates to give a reasonable CCAA-specific default.
export const CCAA_LIST: CcaaData[] = [
  { id: 'andalucia',     name: { es: 'Andalucía', en: 'Andalusia' },              itpPct: 7,    ajdPct: 1.2,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.45 },
  { id: 'aragon',        name: { es: 'Aragón', en: 'Aragon' },                    itpPct: 8,    ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.40 },
  { id: 'asturias',      name: { es: 'Principado de Asturias', en: 'Asturias' },  itpPct: 8,    ajdPct: 1.2,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.45 },
  { id: 'baleares',      name: { es: 'Illes Balears', en: 'Balearic Islands' },   itpPct: 8,    ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.50 },
  { id: 'canarias',      name: { es: 'Canarias', en: 'Canary Islands' },          itpPct: 6.5,  ajdPct: 0.75, newHomeTaxPct: 7,   newHomeTaxLabel: 'IGIC', avgIbiPct: 0.35 },
  { id: 'cantabria',     name: { es: 'Cantabria', en: 'Cantabria' },              itpPct: 9,   ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.45 },
  { id: 'castillaleon',  name: { es: 'Castilla y León', en: 'Castile and León' }, itpPct: 8,    ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.45 },
  { id: 'castillamancha',name: { es: 'Castilla-La Mancha', en: 'Castilla-La Mancha' }, itpPct: 9, ajdPct: 1.5, newHomeTaxPct: 10, newHomeTaxLabel: 'IVA', avgIbiPct: 0.50 },
  { id: 'cataluna',      name: { es: 'Cataluña', en: 'Catalonia' },               itpPct: 10,   ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.60 },
  { id: 'valencia',      name: { es: 'Comunitat Valenciana', en: 'Valencian Community' }, itpPct: 9, ajdPct: 1.4, newHomeTaxPct: 10, newHomeTaxLabel: 'IVA', avgIbiPct: 0.55 },
  { id: 'extremadura',   name: { es: 'Extremadura', en: 'Extremadura' },          itpPct: 8,    ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.50 },
  { id: 'galicia',       name: { es: 'Galicia', en: 'Galicia' },                  itpPct: 8,    ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.40 },
  { id: 'madrid',        name: { es: 'Comunidad de Madrid', en: 'Community of Madrid' }, itpPct: 6, ajdPct: 0.75, newHomeTaxPct: 10, newHomeTaxLabel: 'IVA', avgIbiPct: 0.40 },
  { id: 'murcia',        name: { es: 'Región de Murcia', en: 'Region of Murcia' },itpPct: 7.75,    ajdPct: 1.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.50 },
  { id: 'navarra',       name: { es: 'Comunidad Foral de Navarra', en: 'Navarre' },itpPct: 6,   ajdPct: 0.5,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.35 },
  { id: 'paisvasco',     name: { es: 'País Vasco', en: 'Basque Country' },        itpPct: 4,    ajdPct: 0,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.30 },
  { id: 'rioja',         name: { es: 'La Rioja', en: 'La Rioja' },                itpPct: 7,    ajdPct: 1,  newHomeTaxPct: 10,  newHomeTaxLabel: 'IVA', avgIbiPct: 0.45 },
  { id: 'ceuta',         name: { es: 'Ceuta', en: 'Ceuta' },                      itpPct: 3,    ajdPct: 0.25,  newHomeTaxPct: 4,   newHomeTaxLabel: 'IPSI', avgIbiPct: 0.35 },
  { id: 'melilla',       name: { es: 'Melilla', en: 'Melilla' },                  itpPct: 3,    ajdPct: 0.25,  newHomeTaxPct: 4,   newHomeTaxLabel: 'IPSI', avgIbiPct: 0.35 },
];

type Brackets = ReadonlyArray<readonly [ceiling: number, ratePercent: number]>;

function progressiveTax(base: number, brackets: Brackets) {
  let total = 0;
  let lower = 0;
  for (const [upper, rate] of brackets) {
    if (base <= lower) break;
    total += (Math.min(base, upper) - lower) * rate / 100;
    lower = upper;
  }
  return total;
}

const ITP_PROGRESSIVE: Partial<Record<string, Brackets>> = {
  aragon: [[400000, 8], [450000, 8.5], [500000, 9], [750000, 9.5], [Infinity, 10]],
  baleares: [[400000, 8], [600000, 9], [1000000, 10], [2000000, 12], [Infinity, 13]],
  castillaleon: [[250000, 8], [Infinity, 10]],
  cataluna: [[600000, 10], [900000, 11], [1500000, 12], [Infinity, 13]],
  extremadura: [[360000, 8], [600000, 10], [Infinity, 11]],
};

const SAVINGS_COMMON: Brackets = [[6000, 19], [50000, 21], [200000, 23], [300000, 27], [Infinity, 30]];
const SAVINGS_NAVARRE: Brackets = [[6000, 20], [10000, 22], [15000, 24], [200000, 26], [300000, 27], [Infinity, 28]];
const SAVINGS_BASQUE: Brackets = [
  [7500, 19], [15000, 20], [30000, 22], [50000, 24], [90000, 25.5],
  [120000, 26], [240000, 26.5], [300000, 27], [Infinity, 28],
];

export function calcSavingsTax(gain: number, regionId: string) {
  const scale = regionId === 'navarra' ? SAVINGS_NAVARRE : regionId === 'paisvasco' ? SAVINGS_BASQUE : SAVINGS_COMMON;
  return progressiveTax(gain, scale);
}

export type Region = (typeof CCAA_LIST)[number];

export function calcPurchaseTax(price: number, homeType: HomeType, region: Region, fiscalValue = 0) {
  // For ITP and AJD the estimate uses the higher of price and the applicable fiscal value.
  const base = Math.max(price, fiscalValue);
  if (homeType === 'new') {
    const deedRate = region.id === 'baleares' && base >= 1000000 ? 2 : region.ajdPct;
    return {
      total: price * region.newHomeTaxPct / 100 + base * deedRate / 100,
      transactionRate: region.newHomeTaxPct,
      deedRate,
    };
  }
  const brackets = ITP_PROGRESSIVE[region.id];
  let rate = region.itpPct;
  // Asturias and Valencia apply one rate to the whole base.
  if (region.id === 'asturias' && base > 300000) rate = base <= 500000 ? 9 : 10;
  if (region.id === 'valencia' && base > 1000000) rate = 11;
  if (!brackets || base <= 0) return { total: base * rate / 100, transactionRate: rate, deedRate: 0 };
  const total = progressiveTax(base, brackets);
  const averageRate = total / base * 100;
  if (region.id !== 'baleares') return { total, transactionRate: averageRate, deedRate: 0 };
  // Balearic law rounds the average rate up only if the third decimal exceeds five.
  const thousandths = Math.floor(averageRate * 1000 + 1e-8);
  const roundedRate = Math.floor((thousandths + 4) / 10) / 100;
  return { total: base * roundedRate / 100, transactionRate: roundedRate, deedRate: 0 };
}
