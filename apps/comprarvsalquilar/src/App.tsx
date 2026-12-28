import { monthlyPayment, simulate } from "./calculations";
import { calcPurchaseTax, CCAA_LIST } from "./taxes";
import type { HomeType } from "./taxes";
import React, { useState, useMemo, useEffect, useRef, useId } from 'react';
import {
  ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis,
  Tooltip, Legend, ReferenceLine, CartesianGrid,
} from 'recharts';

// ─── Types & Constants ──────────────────────────────────────────

type Lang = 'es' | 'en';
type ThemeMode = 'light' | 'dark';

const LANG_STORAGE_KEY = 'finanzas.lang';
const THEME_STORAGE_KEY = 'finanzas.theme';
const getStoredLang = (): Lang => {
  if (typeof window === 'undefined') return 'es';
  const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
  return stored === 'en' ? 'en' : 'es';
};

const getStoredThemeChoice = (): ThemeMode | null => {
  if (typeof window === 'undefined') return null;
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
};

const resolveTheme = (themeChoice: ThemeMode | null): ThemeMode => {
  if (themeChoice) return themeChoice;
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function formatEUR(n: number, locale: string): string {
  return n.toLocaleString(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
}

function formatPct(n: number, locale: string, decimals = 2): string {
  return n.toLocaleString(locale, { style: 'percent', minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

// ─── Simulation Engine ──────────────────────────────────────────

// ─── i18n ───────────────────────────────────────────────────────

const TEXTS = {
  es: {
    back: 'Volver a Inicio',
    title: 'Comprar o alquilar',
    subtitle: 'Compara el patrimonio neto de comprar o alquilar e invertir la diferencia, año a año.',
    langES: 'ES',
    langEN: 'EN',
    shareLink: 'Compartir',
    shareCopied: 'Enlace copiado',
    shareReady: 'Listo para compartir',
    // Property
    propertyTitle: 'Propiedad',
    homePrice: 'Precio de la vivienda',
    downPayment: 'Entrada',
    homeType: 'Tipo de vivienda',
    homeTypeNew: 'Nueva',
    homeTypeUsed: 'Segunda mano',
    ccaa: 'Comunidad Autónoma',
    appreciation: 'Revalorización anual',
    sellingCosts: 'Gastos de venta',
    sellingCostsInfo: 'Gastos pagados por el vendedor, como la comisión de agencia. Se aplican sobre el precio de venta.',
    // Mortgage
    mortgageTitle: 'Hipoteca',
    tin: 'Tipo de interés (TIN)',
    term: 'Plazo',
    ibi: 'IBI (anual)',
    ibiInfo: 'Impuesto sobre Bienes Inmuebles. Se calcula como % del valor de la vivienda (aprox. equivalente a aplicar el tipo del IBI sobre el valor catastral).',
    maintenance: 'Mantenimiento (anual)',
    maintenanceInfo: 'Reparaciones, derramas, reformas. Se calcula como % del valor actual de la vivienda.',
    community: 'Comunidad (mensual)',
    insurance: 'Seguro hogar (anual)',
    // Rent
    rentTitle: 'Alquiler e inversión',
    monthlyRent: 'Alquiler mensual',
    rentIncrease: 'Subida anual del alquiler',
    msciReturn: 'Rentabilidad MSCI World',
    msciInfo: 'Rentabilidad nominal anual supuesta para la inversión. Introduce el rendimiento esperado después de comisiones y antes de IRPF.',
    // Tax
    taxTitle: 'Impuestos de compra',
    purchaseTax: 'Impuesto de compra',
    fiscalValue: 'Valor fiscal del inmueble (€)',
    fiscalValueInfo: 'Opcional. Introduce el valor de referencia u otro valor fiscal aplicable si supera el precio. Afecta al ITP o AJD.',
    saleGainExempt: 'Ganancia de la vivienda exenta por reinversión total.',
    purchaseTaxUsedLabel: 'ITP',
    notaryCost: 'Notaría, registro, gestoría',
    notaryCostInfo: 'Introduce el coste estimado de notaría, registro y gestoría de la compra como porcentaje del precio.',
    totalUpfront: 'Coste total inicial',
    totalUpfrontInfo: 'Entrada + impuestos + notaría. Todo el dinero necesario para comprar.',
    reinvestment: 'Exención por reinversión',
    reinvestmentInfo: 'Actívalo si cumples los requisitos y reinviertes todo el importe de la venta computable, tras restar el principal pendiente. En régimen común se permite reinvertir en los dos años anteriores o posteriores a la venta. El cálculo aplica la regla general de tres años de ocupación.',
    reinvestmentYes: 'Sí, reinversión total',
    reinvestmentNo: 'No',
    // Summary
    summaryMonthly: 'Cuota mensual',
    summaryMonthlyInfo: 'Solo la cuota de la hipoteca (capital + intereses).',
    summaryTotalInterest: 'Intereses totales',
    summaryHomeValue: 'Valor vivienda',
    summaryNetEquity: 'Patrimonio neto',
    summaryNetEquityInfo: 'Importe neto tras vender la vivienda, cancelar la hipoteca y liquidar la inversión acumulada al comprar.',
    atYear: 'al año',
    // Chart
    chartTitle: 'Estrategia de Salida',
    chartBuyLine: 'Comprar y vender',
    chartRentLine: 'Alquilar e invertir',
    exitYear: 'Año de salida',
    breakEvenYear: 'Año de break-even',
    noBreakEven: 'No se alcanza',
    // Exit analysis
    exitTitle: 'Análisis al Año',
    buySection: 'Comprar y Vender (neto)',
    rentSection: 'Alquilar e Invertir (neto)',
    comparison: 'Comparativa',
    salePrice: 'Precio de venta',
    sellingCostsLabel: 'Gastos de venta',
    loanPayoff: 'Hipoteca pendiente',
    capGainsTaxBuy: 'IRPF sobre venta e inversión',
    grossProceeds: 'Patrimonio neto (compra)',
    downPaymentOut: 'Entrada (desembolso)',
    totalInterestPaid: 'Intereses pagados',
    totalOwnership: 'IBI + mantenim. + comunidad + seguro',
    purchaseTaxesPaid: 'Impuestos de compra + notaría',
    initialInvestment: 'Inversión inicial (MSCI)',
    initialInvestmentInfo: 'Entrada + impuestos + notaría: el dinero que no gastas en comprar y que inviertes en MSCI World.',
    monthlySavings: 'Ahorro mensual invertido',
    monthlySavingsInfo: 'Si el alquiler cuesta menos, se invierte la diferencia. Si comprar cuesta menos, la diferencia se invierte en el escenario de compra.',
    portfolioValue: 'Valor del portfolio',
    totalRentPaid: 'Alquiler total pagado',
    capGainsTaxRent: 'Plusvalía MSCI (impuesto)',
    netPortfolio: 'Patrimonio neto (alquiler)',
    buyAdvantage: 'Ventaja de comprar',
    rentAdvantage: 'Ventaja de alquilar',
    // Notes
    notesTitle: 'Notas',
    notes: [
      'Se aplican las escalas del ahorro de 2026 de régimen común (19–30 %), Navarra o País Vasco, según la ubicación de la vivienda. El modelo supone que tu residencia fiscal coincide con ella y liquida las inversiones y la vivienda al salir.',
      'La exención por reinversión es opcional, solo simula reinversión total y se aplica desde el tercer año. Se mantienen los tipos fiscales de 2026 durante toda la proyección.',
      'A igual presupuesto, la opción con menor coste mensual invierte la diferencia. El alquiler también invierte la entrada y los gastos de compra que evita.',
      'Los impuestos de compra usan los tipos generales de 2026. El IBI es una estimación editable sobre el valor de mercado. Los tipos reducidos y las deducciones personales pueden alterar el resultado.',
      'La rentabilidad, la revalorización y el crecimiento del alquiler son supuestos nominales. No se incluye la plusvalía municipal.',
    ],
    years: 'años',
    monthlyBuyCostLabel: 'Coste mensual compra',
    monthlyRentLabel: 'Alquiler mensual',
  },
  en: {
    back: 'Back to Home',
    title: 'Buy or Rent?',
    subtitle: 'Calculate the year when buying a home beats renting and investing the difference. Adapted to Spanish tax system with region-specific taxes.',
    langES: 'ES',
    langEN: 'EN',
    shareLink: 'Share',
    shareCopied: 'Link copied',
    shareReady: 'Ready to share',
    propertyTitle: 'Property',
    homePrice: 'Home price',
    downPayment: 'Down payment',
    homeType: 'Home type',
    homeTypeNew: 'New build',
    homeTypeUsed: 'Resale',
    ccaa: 'Region (CCAA)',
    appreciation: 'Annual appreciation',
    sellingCosts: 'Selling costs',
    sellingCostsInfo: 'Seller costs such as agent fees. Applied to the sale price.',
    mortgageTitle: 'Mortgage',
    tin: 'Interest rate (TIN)',
    term: 'Term',
    ibi: 'Property tax / IBI (annual)',
    ibiInfo: 'IBI (Impuesto sobre Bienes Inmuebles). Calculated as % of home value (approximation of the IBI rate applied to cadastral value).',
    maintenance: 'Maintenance (annual)',
    maintenanceInfo: 'Repairs, levies, renovations. Calculated as % of current home value.',
    community: 'HOA fees (monthly)',
    insurance: 'Home insurance (annual)',
    rentTitle: 'Rent & Invest',
    monthlyRent: 'Monthly rent',
    rentIncrease: 'Annual rent increase',
    msciReturn: 'MSCI World return',
    msciInfo: 'Assumed nominal annual return. Enter your expected return after fees and before income tax.',
    taxTitle: 'Purchase Taxes',
    purchaseTax: 'Purchase tax',
    fiscalValue: 'Property tax valuation (€)',
    fiscalValueInfo: 'Optional. Enter the applicable tax valuation if it exceeds the purchase price. It affects transfer tax or stamp duty.',
    saleGainExempt: 'The gain on the home is exempt under full reinvestment.',
    purchaseTaxUsedLabel: 'ITP',
    notaryCost: 'Notary, registry, agency',
    notaryCostInfo: 'Enter estimated notary, registration and administration costs as a percentage of the purchase price.',
    totalUpfront: 'Total upfront cost',
    totalUpfrontInfo: 'Down payment + taxes + notary. All cash needed to buy.',
    reinvestment: 'Reinvestment exemption',
    reinvestmentInfo: 'Enable if you qualify and reinvest all eligible proceeds after repaying the outstanding principal. Under the common regime, the window is two years either side of the sale. The simulation assumes the usual three-year occupancy rule.',
    reinvestmentYes: 'Yes, full reinvestment',
    reinvestmentNo: 'No',
    summaryMonthly: 'Monthly payment',
    summaryMonthlyInfo: 'Mortgage payment only (principal + interest).',
    summaryTotalInterest: 'Total interest',
    summaryHomeValue: 'Home value',
    summaryNetEquity: 'Net equity',
    summaryNetEquityInfo: 'Net proceeds after selling the home, repaying the mortgage and liquidating the buyer’s investments.',
    atYear: 'at year',
    chartTitle: 'Exit Strategy',
    chartBuyLine: 'Buy & sell',
    chartRentLine: 'Rent & invest',
    exitYear: 'Exit year',
    breakEvenYear: 'Break-even year',
    noBreakEven: 'Not reached',
    exitTitle: 'Analysis at Year',
    buySection: 'Buy & Sell (after-tax)',
    rentSection: 'Rent & Invest (after-tax)',
    comparison: 'Head-to-Head',
    salePrice: 'Sale price',
    sellingCostsLabel: 'Selling costs',
    loanPayoff: 'Loan payoff',
    capGainsTaxBuy: 'Tax on home sale and investments',
    grossProceeds: 'Net worth (buying)',
    downPaymentOut: 'Down payment (out)',
    totalInterestPaid: 'Interest paid',
    totalOwnership: 'IBI + maint. + HOA + insurance',
    purchaseTaxesPaid: 'Purchase taxes + notary',
    initialInvestment: 'Initial investment (MSCI)',
    initialInvestmentInfo: 'Down payment + taxes + notary: the money you don\'t spend on buying, invested in MSCI World.',
    monthlySavings: 'Monthly savings invested',
    monthlySavingsInfo: 'If renting costs less, the renter invests the difference. If buying costs less, the buyer invests the difference.',
    portfolioValue: 'Portfolio value',
    totalRentPaid: 'Total rent paid',
    capGainsTaxRent: 'MSCI capital gains tax',
    netPortfolio: 'Net wealth (rent)',
    buyAdvantage: 'Buying Wins',
    rentAdvantage: 'Renting Wins',
    notesTitle: 'Notes',
    notes: [
      'The simulation uses the 2026 savings tax scales for the common regime (19–30%), Navarre or the Basque Country. It assumes tax residence in the same region as the property, and liquidates investments and the property at exit.',
      'The optional exemption models full reinvestment only and applies from year three. The projection holds 2026 tax rates constant.',
      'With the same budget, the cheaper option invests the monthly difference. The renter also invests the down payment and purchase costs avoided.',
      'Purchase tax uses 2026 standard rates. Property tax is an editable estimate based on market value. Reduced rates and individual relief can change the result.',
      'Investment returns, property appreciation and rent growth are nominal assumptions. Municipal capital gains tax is excluded.',
    ],
    years: 'yrs',
    monthlyBuyCostLabel: 'Monthly buy cost',
    monthlyRentLabel: 'Monthly rent',
  },
} as const;

type I18n = { [K in keyof typeof TEXTS['es']]: (typeof TEXTS['es'])[K] };

// ─── Utility Components ─────────────────────────────────────────

function InfoTip({ content, label = 'Info', side = 'bottom', className = '' }: { content: React.ReactNode; label?: string; side?: 'top' | 'bottom'; className?: string }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: Event) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span className={`relative inline-flex ${className}`}>
      <button ref={btnRef} type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(v => !v)}
        className={`inline-flex items-center justify-center w-4 h-4 text-[10px] rounded-full border align-middle focus:outline-none focus:ring-2 focus:ring-cyan-500 ${open ? 'border-cyan-400 text-cyan-700 bg-cyan-50' : 'border-gray-300 text-gray-600 bg-white'}`}>
        i
      </button>
      {open && (
        <div ref={popRef} id={id} role="tooltip"
          className={`absolute z-50 ${side === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'} left-1/2 -translate-x-1/2 max-w-[280px] text-xs p-2.5 rounded-lg border bg-white shadow-lg text-gray-700`}>
          {content}
        </div>
      )}
    </span>
  );
}

// ─── Custom Chart Tooltip ───────────────────────────────────────

function ChartTooltipContent({ active, payload, label, locale, t }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-lg text-xs">
      <p className="font-semibold mb-1">{t.exitYear}: {label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} style={{ color: entry.color }} className="flex justify-between gap-4">
          <span>{entry.name}:</span>
          <span className="font-medium">{formatEUR(entry.value, locale)}</span>
        </p>
      ))}
    </div>
  );
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5V5" />
      <path d="M12 19v2.5" />
      <path d="M4.9 4.9 6.7 6.7" />
      <path d="M17.3 17.3 19.1 19.1" />
      <path d="M2.5 12H5" />
      <path d="M19 12h2.5" />
      <path d="M4.9 19.1 6.7 17.3" />
      <path d="M17.3 6.7 19.1 4.9" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 14.1A8.8 8.8 0 1 1 9.9 3a7 7 0 0 0 11.1 11.1Z" />
    </svg>
  );
}

// ─── Main App ───────────────────────────────────────────────────

export default function App() {
  const [lang, setLang] = useState<Lang>(getStoredLang);
  const [themeChoice, setThemeChoice] = useState<ThemeMode | null>(getStoredThemeChoice);
  const t = TEXTS[lang] as I18n;
  const locale = lang === 'es' ? 'es-ES' : 'en-GB';
  const activeTheme = resolveTheme(themeChoice);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    }
  }, [lang]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const resolved = themeChoice ?? (media.matches ? 'dark' : 'light');
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
    };
    applyTheme();
    if (themeChoice !== null) {
      return;
    }
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [themeChoice]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    if (themeChoice) {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeChoice);
    } else {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    }
  }, [themeChoice]);

  // ─── Input State ────────────────────────────────────────────
  const [homePrice, setHomePrice] = useState(250000);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [fiscalValue, setFiscalValue] = useState(0);
  const [homeType, setHomeType] = useState<HomeType>('used');
  const [ccaaId, setCcaaId] = useState('cataluna');
  const [appreciationPct, setAppreciationPct] = useState(3.0);
  const [sellingCostPct, setSellingCostPct] = useState(3.0);

  const [tinPct, setTinPct] = useState(2.50);
  const [termYears, setTermYears] = useState(30);
  const [ibiPct, setIbiPct] = useState(() => (CCAA_LIST.find(c => c.id === 'cataluna')?.avgIbiPct ?? 0.60));
  const [maintenancePct, setMaintenancePct] = useState(1.0);
  const [communityMonthly, setCommunityMonthly] = useState(50);
  const [insuranceAnnual, setInsuranceAnnual] = useState(300);
  const [notaryCostPct, setNotaryCostPct] = useState(2.0);

  const [monthlyRent, setMonthlyRent] = useState(900);
  const [rentIncreasePct, setRentIncreasePct] = useState(2.5);
  const [msciReturnPct, setMsciReturnPct] = useState(7.0);

  const [reinvestmentExemption, setReinvestmentExemption] = useState(false);
  const [exitYear, setExitYear] = useState(10);
  const [panels, setPanels] = useState({ property: false, costs: false, notes: false });
  const allOpen = Object.values(panels).every(Boolean);
  const toggleAll = () => setPanels({ property: !allOpen, costs: !allOpen, notes: !allOpen });
  const panelProps = (key: keyof typeof panels) => ({
    open: panels[key],
    onToggle: (event: React.SyntheticEvent<HTMLDetailsElement>) => {
      const open = event.currentTarget.open;
      setPanels(prev => prev[key] === open ? prev : { ...prev, [key]: open });
    },
  });
  const label = (spanish: string, english: string) => lang === 'es' ? spanish : english;

  const [shareUrl, setShareUrl] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const skipIbiSync = useRef(false);

  const ccaa = useMemo(() => CCAA_LIST.find(c => c.id === ccaaId) || CCAA_LIST[12], [ccaaId]);

  // Update IBI default when CCAA changes (skip when restoring from share URL)
  useEffect(() => {
    if (skipIbiSync.current) { skipIbiSync.current = false; return; }
    setIbiPct(ccaa.avgIbiPct);
  }, [ccaa]);

  // ─── Share URL: encode/decode state in URL ────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('s');
    if (!raw) return;
    try {
      const d = JSON.parse(atob(raw));
      if (!d || typeof d !== 'object') return;
      skipIbiSync.current = true;
      if (typeof d.hp === 'number') setHomePrice(clamp(d.hp, 0, 10_000_000));
      if (typeof d.dp === 'number') setDownPaymentPct(clamp(d.dp, 5, 100));
      if (d.ht === 'new' || d.ht === 'used') setHomeType(d.ht);
      if (typeof d.cc === 'string' && CCAA_LIST.some(c => c.id === d.cc)) setCcaaId(d.cc);
      if (typeof d.ap === 'number') setAppreciationPct(clamp(d.ap, -10, 10));
      if (typeof d.sc === 'number') setSellingCostPct(clamp(d.sc, 0, 10));
      if (typeof d.tin === 'number') setTinPct(clamp(d.tin, 0.5, 8));
      if (typeof d.ty === 'number') setTermYears(clamp(Math.round(d.ty), 5, 40));
      if (typeof d.ibi === 'number') setIbiPct(clamp(d.ibi, 0, 2));
      if (typeof d.mp === 'number') setMaintenancePct(clamp(d.mp, 0, 3));
      if (typeof d.cm === 'number') setCommunityMonthly(clamp(d.cm, 0, 2000));
      if (typeof d.ia === 'number') setInsuranceAnnual(clamp(d.ia, 0, 10000));
      if (typeof d.nc === 'number') setNotaryCostPct(clamp(d.nc, 0, 10));
      if (typeof d.mr === 'number') setMonthlyRent(clamp(d.mr, 0, 20000));
      if (typeof d.ri === 'number') setRentIncreasePct(clamp(d.ri, 0, 10));
      if (typeof d.ms === 'number') setMsciReturnPct(clamp(d.ms, -15, 15));
      if (typeof d.re === 'boolean') setReinvestmentExemption(d.re);
      if (typeof d.ey === 'number') setExitYear(clamp(Math.round(d.ey), 1, 40));
      if (typeof d.fv === 'number') setFiscalValue(clamp(d.fv, 0, 50_000_000));
    } catch { /* ignore invalid share data */ }
  }, []);

  const onShare = async () => {
    const payload = btoa(JSON.stringify({
      hp: homePrice, fv: fiscalValue, dp: downPaymentPct, ht: homeType, cc: ccaaId,
      ap: appreciationPct, sc: sellingCostPct, tin: tinPct, ty: termYears,
      ibi: ibiPct, mp: maintenancePct, cm: communityMonthly, ia: insuranceAnnual,
      nc: notaryCostPct, mr: monthlyRent, ri: rentIncreasePct, ms: msciReturnPct,
      re: reinvestmentExemption, ey: exitYear,
    }));
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('s', payload);
    const nextUrl = url.toString();
    setShareUrl(nextUrl);
    setShareCopied(false);
    try {
      await navigator.clipboard.writeText(nextUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch { /* clipboard not available */ }
  };

  // ─── Derived Values ─────────────────────────────────────────
  const downPayment = homePrice * downPaymentPct / 100;
  const loanAmount = homePrice - downPayment;
  const taxes = calcPurchaseTax(homePrice, homeType, ccaa, fiscalValue);
  const purchaseTax = taxes.total;
  const notaryCost = homePrice * notaryCostPct / 100;
  const totalUpfront = downPayment + purchaseTax + notaryCost;
  const monthlyMortgage = useMemo(() => monthlyPayment(loanAmount, tinPct / 1200, termYears * 12), [tinPct, termYears, loanAmount]);

  const purchaseTaxLabel = homeType === 'used' ? t.purchaseTaxUsedLabel
    : ccaa.newHomeTaxLabel + (taxes.deedRate ? ' + AJD' : '');
  const rateLabel = (rate: number) => formatPct(rate / 100, locale);
  const purchaseTaxDetail = homeType === 'new' && taxes.deedRate > 0
    ? rateLabel(taxes.transactionRate) + ' + ' + rateLabel(taxes.deedRate)
    : rateLabel(taxes.transactionRate);

  // ─── Simulation ─────────────────────────────────────────────
  const yearlyData = useMemo(() => simulate({
    homePrice, fiscalValue, downPaymentPct, homeType, ccaa, appreciationPct, sellingCostPct,
    tinPct, termYears, ibiPct, maintenancePct, communityMonthly, insuranceAnnual,
    notaryCostPct, monthlyRent, rentIncreasePct, msciReturnPct, reinvestmentExemption,
  }), [homePrice, fiscalValue, downPaymentPct, homeType, ccaa, appreciationPct, sellingCostPct,
    tinPct, termYears, ibiPct, maintenancePct, communityMonthly, insuranceAnnual,
    notaryCostPct, monthlyRent, rentIncreasePct, msciReturnPct, reinvestmentExemption]);

  const clampedExitYear = clamp(exitYear, 1, termYears);
  const exitData = yearlyData[clampedExitYear - 1];

  // Break-even year: first year where buy advantage >= 0
  const breakEvenYear = useMemo(() => {
    const idx = yearlyData.findIndex(d => d.buyAdvantage >= 0);
    return idx >= 0 ? idx + 1 : null;
  }, [yearlyData]);

  // Chart data
  const chartData = useMemo(() => yearlyData.map(d => ({
    year: d.year,
    buy: Math.round(d.netWorthBuy),
    rent: Math.round(d.netPortfolioAfterTax),
  })), [yearlyData]);

  // Summary values (at end of term)
  const finalData = yearlyData[yearlyData.length - 1];

  // ─── Render ─────────────────────────────────────────────────
  const notesArr = t.notes;
  const comparisonLabel = !exitData || exitData.buyAdvantage === 0
    ? label('Empate', 'Tie')
    : exitData.buyAdvantage > 0 ? t.buyAdvantage : t.rentAdvantage;

  return (
    <>
      <div className="screen">
        {/* ── Header ── */}
        <div className="topbar bg-white/80 backdrop-blur border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
            <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-600 hover:text-cyan-700 hover:underline">
              <span aria-hidden="true">&larr;</span>{t.back}
            </a>
            <div className="flex items-center gap-2">
              <div
                className="inline-flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm"
                role="group"
                aria-label={lang === 'es' ? 'Selector de tema' : 'Theme switcher'}
              >
                <button
                  type="button"
                  onClick={() => setThemeChoice('light')}
                  aria-label={lang === 'es' ? 'Tema claro' : 'Light theme'}
                  aria-pressed={activeTheme === 'light'}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    activeTheme === 'light' ? 'bg-cyan-600 text-white' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <SunIcon />
                </button>
                <button
                  type="button"
                  onClick={() => setThemeChoice('dark')}
                  aria-label={lang === 'es' ? 'Tema oscuro' : 'Dark theme'}
                  aria-pressed={activeTheme === 'dark'}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    activeTheme === 'dark' ? 'bg-cyan-600 text-white' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <MoonIcon />
                </button>
              </div>
              <div className="inline-flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm" role="group" aria-label="Language">
                {(['es', 'en'] as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    aria-pressed={lang === l}
                    className={`inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                      lang === l ? 'bg-cyan-600 text-white' : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="page space-y-4">
          {/* ── Title ── */}
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <div className="heading grow">
                <h1>{t.title}</h1>
                <button className="expand cursor-pointer" aria-expanded={allOpen} onClick={toggleAll}>
                  {allOpen ? label('Contraer detalles', 'Collapse details') : label('Mostrar todo', 'Expand all')}
                </button>
              </div>
              <button
                type="button"
                onClick={onShare}
                className="rounded-full border border-cyan-600 bg-cyan-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-cyan-700 hover:border-cyan-700 transition-colors no-print"
              >
                {t.shareLink}
              </button>
            </div>
            <p className="text-sm md:text-base text-gray-700">{t.subtitle}</p>
            {shareUrl && (
              <div className="mt-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-xs text-gray-600 no-print">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-400">
                  {t.shareReady}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs text-gray-700 shadow-sm"
                  />
                  {shareCopied && (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                      {t.shareCopied}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="calculator">
            <div className="space-y-4">
              <div className="bg-white rounded-2xl shadow p-4 space-y-3">
                <h2 className="font-semibold text-lg">{t.propertyTitle}</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t.homePrice}</label>
                  <div className="relative">
                    <input
                      type="number"
                      className="w-full border rounded-xl p-2 pr-8 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      aria-label={t.homePrice}
                      value={homePrice}
                      onChange={(e) => setHomePrice(clamp(Number(e.target.value) || 0, 0, 10_000_000))}
                      min={0}
                      step={5000}
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none">
                      &euro;
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t.downPayment}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      className="flex-1 accent-cyan-600"
                      min={5}
                      max={100}
                      step={1}
                      aria-label={t.downPayment}
                      value={downPaymentPct}
                      onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                    />
                    <span className="text-sm font-medium w-12 text-right">{downPaymentPct}%</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{formatEUR(downPayment, locale)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t.homeType}</label>
                  <div className="flex gap-2">
                    {(['used', 'new'] as HomeType[]).map((ht) => (
                      <label key={ht} className="cursor-pointer flex-1">
                        <input
                          type="radio"
                          name="homeType"
                          className="sr-only peer"
                          checked={homeType === ht}
                          onChange={() => setHomeType(ht)}
                        />
                        <span className="block text-center text-sm py-1.5 rounded-lg border border-gray-300 peer-checked:bg-cyan-600 peer-checked:text-white peer-checked:border-cyan-600 select-none">
                          {ht === 'new' ? t.homeTypeNew : t.homeTypeUsed}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t.ccaa}</label>
                  <select
                    className="w-full border rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    aria-label={t.ccaa}
                    value={ccaaId}
                    onChange={(e) => setCcaaId(e.target.value)}
                  >
                    {CCAA_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name[lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <details {...panelProps('property')}>
                  <summary className="cursor-pointer">
                    {label('Valor fiscal, revalorización y venta', 'Tax value, appreciation and sale')}
                  </summary>
                  <div className="space-y-3 pt-3">
                    <div>
                      <label htmlFor="fiscal-value" className="block text-sm font-medium mb-1">
                        {t.fiscalValue} <InfoTip content={t.fiscalValueInfo} />
                      </label>
                      <input
                        id="fiscal-value"
                        type="number"
                        min={0}
                        max={50_000_000}
                        step={1000}
                        className="w-full border rounded-xl p-2"
                        value={fiscalValue || ''}
                        onChange={(event) => setFiscalValue(clamp(Number(event.target.value) || 0, 0, 50_000_000))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t.appreciation}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          className="flex-1 accent-cyan-600"
                          min={-10}
                          max={10}
                          step={0.5}
                          aria-label={t.appreciation}
                          value={appreciationPct}
                          onChange={(e) => setAppreciationPct(Number(e.target.value))}
                        />
                        <span className="text-sm font-medium w-12 text-right">{appreciationPct.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1 inline-flex items-center gap-1">
                        {t.sellingCosts}
                        <InfoTip content={t.sellingCostsInfo} />
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          className="flex-1 accent-cyan-600"
                          min={0}
                          max={10}
                          step={0.5}
                          aria-label={t.sellingCosts}
                          value={sellingCostPct}
                          onChange={(e) => setSellingCostPct(Number(e.target.value))}
                        />
                        <span className="text-sm font-medium w-12 text-right">{sellingCostPct.toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                </details>
              </div>
              <div className="bg-white rounded-2xl shadow p-4 space-y-3">
                <h2 className="font-semibold text-lg">{t.mortgageTitle}</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t.tin}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      className="flex-1 accent-cyan-600"
                      min={0.5}
                      max={8}
                      step={0.05}
                      aria-label={t.tin}
                      value={tinPct}
                      onChange={(e) => setTinPct(Number(e.target.value))}
                    />
                    <span className="text-sm font-medium w-14 text-right">{tinPct.toFixed(2)}%</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t.term}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      className="flex-1 accent-cyan-600"
                      min={5}
                      max={40}
                      step={1}
                      aria-label={t.term}
                      value={termYears}
                      onChange={(e) => {
                        setTermYears(Number(e.target.value));
                        setExitYear(Math.min(exitYear, Number(e.target.value)));
                      }}
                    />
                    <span className="text-sm font-medium w-16 text-right">
                      {termYears} {t.years}
                    </span>
                  </div>
                </div>
                <details {...panelProps('costs')}>
                  <summary className="cursor-pointer">
                    {label('IBI y gastos de propiedad', 'IBI and ownership costs')}
                  </summary>
                  <div className="space-y-3 pt-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1 inline-flex items-center gap-1">
                        {t.ibi}
                        <InfoTip content={t.ibiInfo} />
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          className="flex-1 accent-cyan-600"
                          min={0}
                          max={2}
                          step={0.05}
                          aria-label={t.ibi}
                          value={ibiPct}
                          onChange={(e) => setIbiPct(Number(e.target.value))}
                        />
                        <span className="text-sm font-medium w-14 text-right">{ibiPct.toFixed(2)}%</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1 inline-flex items-center gap-1">
                        {t.maintenance}
                        <InfoTip content={t.maintenanceInfo} />
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          className="flex-1 accent-cyan-600"
                          min={0}
                          max={3}
                          step={0.1}
                          aria-label={t.maintenance}
                          value={maintenancePct}
                          onChange={(e) => setMaintenancePct(Number(e.target.value))}
                        />
                        <span className="text-sm font-medium w-14 text-right">{maintenancePct.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t.community}</label>
                      <div className="relative">
                        <input
                          type="number"
                          className="w-full border rounded-xl p-2 pr-12 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          aria-label={t.community}
                          value={communityMonthly}
                          onChange={(e) => setCommunityMonthly(clamp(Number(e.target.value) || 0, 0, 2000))}
                          min={0}
                          step={10}
                        />
                        <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none text-sm">
                          &euro;/m
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t.insurance}</label>
                      <div className="relative">
                        <input
                          type="number"
                          className="w-full border rounded-xl p-2 pr-14 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          aria-label={t.insurance}
                          value={insuranceAnnual}
                          onChange={(e) => setInsuranceAnnual(clamp(Number(e.target.value) || 0, 0, 10000))}
                          min={0}
                          step={50}
                        />
                        <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none text-sm">
                          &euro;/{lang === 'es' ? 'año' : 'yr'}
                        </span>
                      </div>
                    </div>
                  </div>
                </details>
              </div>
            </div>
            <aside className="space-y-4">
              <div className="result" aria-live="polite">
                <div>
                  {label(
                    'Primer año en que comprar iguala o supera al alquiler',
                    'First year buying matches or beats renting',
                  )}
                </div>
                <strong>{breakEvenYear ? label('Año ', 'Year ') + breakEvenYear : t.noBreakEven}</strong>
                <div>
                  {t.summaryMonthly} · {formatEUR(monthlyMortgage, locale)} <span> / </span> {t.totalUpfront} ·{' '}
                  {formatEUR(totalUpfront, locale)}
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow p-4">
                <h2>{label('Patrimonio neto por año', 'Net worth by year')}</h2>
                <div className="plot w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={chartData}
                      onClick={(e: any) => {
                        if (e?.activeLabel) setExitYear(Number(e.activeLabel));
                      }}
                      margin={{ top: 22, right: 12, left: -6, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                      <XAxis
                        dataKey="year"
                        tick={{ fill: 'var(--muted)', fontSize: 12 }}
                        label={{
                          value: lang === 'es' ? 'Año' : 'Year',
                          position: 'insideBottomRight',
                          offset: -5,
                          fontSize: 12,
                        }}
                      />
                      <YAxis
                        tick={{ fill: 'var(--muted)', fontSize: 11 }}
                        tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
                        label={{ value: '€', position: 'insideTopLeft', offset: -5, fontSize: 12 }}
                      />
                      <Tooltip
                        content={(props: any) => <ChartTooltipContent {...props} locale={locale} t={t} />}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area
                        isAnimationActive={false}
                        type="monotone"
                        dataKey="buy"
                        name={t.chartBuyLine}
                        fill="#0891b220"
                        stroke="#0891b2"
                        strokeWidth={2.5}
                        dot={false}
                      />
                      <Area
                        isAnimationActive={false}
                        type="monotone"
                        strokeDasharray="6 3"
                        dataKey="rent"
                        name={t.chartRentLine}
                        fill="#10b98120"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        dot={false}
                      />
                      <ReferenceLine
                        x={clampedExitYear}
                        stroke="var(--muted)"
                        strokeDasharray="6 4"
                        strokeWidth={2}
                        label={{
                          value: `${lang === 'es' ? 'Año' : 'Y'}${clampedExitYear}`,
                          position: 'top',
                          fontSize: 11,
                          fill: 'var(--muted)',
                        }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <label className="text-sm font-medium text-gray-700 whitespace-nowrap">{t.exitYear}:</label>
                  <input
                    type="range"
                    className="flex-1 accent-cyan-600"
                    min={1}
                    max={termYears}
                    step={1}
                    aria-label={t.exitYear}
                    value={clampedExitYear}
                    onChange={(e) => setExitYear(Number(e.target.value))}
                  />
                  <span className="text-lg font-bold text-cyan-700 w-10 text-center">{clampedExitYear}</span>
                </div>
                {exitData && (
                  <div className="highlight">
                    <div className="paired">
                      <div>
                        {t.chartBuyLine}
                        <b>{formatEUR(exitData.netWorthBuy, locale)}</b>
                      </div>
                      <div>
                        {t.chartRentLine}
                        <b>{formatEUR(exitData.netPortfolioAfterTax, locale)}</b>
                      </div>
                    </div>
                    <div className="mt-2 font-semibold">
                      {comparisonLabel} · {formatEUR(Math.abs(exitData.buyAdvantage), locale)}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
          <div className="calculator costs">
            <div className="bg-white rounded-2xl shadow p-4 space-y-3">
              <h2 className="font-semibold text-lg">{t.rentTitle}</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t.monthlyRent}</label>
                <div className="relative">
                  <input
                    type="number"
                    className="w-full border rounded-xl p-2 pr-12 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    aria-label={t.monthlyRent}
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(clamp(Number(e.target.value) || 0, 0, 20000))}
                    min={0}
                    step={50}
                  />
                  <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none text-sm">
                    &euro;/m
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t.rentIncrease}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    className="flex-1 accent-cyan-600"
                    min={0}
                    max={10}
                    step={0.5}
                    aria-label={t.rentIncrease}
                    value={rentIncreasePct}
                    onChange={(e) => setRentIncreasePct(Number(e.target.value))}
                  />
                  <span className="text-sm font-medium w-12 text-right">{rentIncreasePct.toFixed(1)}%</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 inline-flex items-center gap-1">
                  {t.msciReturn}
                  <InfoTip content={t.msciInfo} />
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    className="flex-1 accent-cyan-600"
                    min={-15}
                    max={15}
                    step={0.5}
                    aria-label={t.msciReturn}
                    value={msciReturnPct}
                    onChange={(e) => setMsciReturnPct(Number(e.target.value))}
                  />
                  <span className="text-sm font-medium w-14 text-right">{msciReturnPct.toFixed(1)}%</span>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-2xl shadow p-4 space-y-3">
              <h2>{t.taxTitle}</h2>
              <div className="text-sm space-y-3">
                <div className="flex justify-between">
                  <span>
                    {t.downPayment} · {downPaymentPct}%
                  </span>
                  <strong>{formatEUR(downPayment, locale)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t.purchaseTax} ({purchaseTaxLabel}: {purchaseTaxDetail})
                  </span>
                  <span className="font-medium">{formatEUR(purchaseTax, locale)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 inline-flex items-center gap-1">
                    {t.notaryCost}
                    <InfoTip content={t.notaryCostInfo} />
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      className="w-16 border rounded-lg px-2 py-0.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      aria-label={t.notaryCost}
                      value={notaryCostPct}
                      onChange={(e) => setNotaryCostPct(clamp(Number(e.target.value) || 0, 0, 10))}
                      min={0}
                      max={10}
                      step={0.5}
                    />
                    <span className="text-gray-500 text-xs">%</span>
                    <span className="font-medium ml-1">{formatEUR(notaryCost, locale)}</span>
                  </div>
                </div>
                <div className="flex justify-between font-semibold highlight">
                  <span className="inline-flex items-center gap-1">
                    {t.totalUpfront}
                    <InfoTip content={t.totalUpfrontInfo} />
                  </span>
                  <span>{formatEUR(totalUpfront, locale)}</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 inline-flex items-center gap-1">
                  {t.reinvestment}
                  <InfoTip content={t.reinvestmentInfo} />
                </label>
                <div className="flex gap-2">
                  <label className="cursor-pointer flex-1">
                    <input
                      type="radio"
                      name="reinvest"
                      className="sr-only peer"
                      checked={reinvestmentExemption}
                      onChange={() => setReinvestmentExemption(true)}
                    />
                    <span className="block text-center text-xs py-1.5 rounded-lg border border-gray-300 peer-checked:bg-cyan-600 peer-checked:text-white peer-checked:border-cyan-600 select-none">
                      {t.reinvestmentYes}
                    </span>
                  </label>
                  <label className="cursor-pointer flex-1">
                    <input
                      type="radio"
                      name="reinvest"
                      className="sr-only peer"
                      checked={!reinvestmentExemption}
                      onChange={() => setReinvestmentExemption(false)}
                    />
                    <span className="block text-center text-xs py-1.5 rounded-lg border border-gray-300 peer-checked:bg-cyan-600 peer-checked:text-white peer-checked:border-cyan-600 select-none">
                      {t.reinvestmentNo}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>
          <h2>
            {label('Al final del plazo', 'At the end of the term')} · {termYears} {t.years}
          </h2>
          {/* ── Summary Cards ── */}
          {finalData && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl shadow p-4 text-center">
                <p className="text-xs text-gray-500 mb-1 inline-flex items-center gap-1 justify-center">
                  {t.summaryMonthly}
                  <InfoTip content={t.summaryMonthlyInfo} side="bottom" />
                </p>
                <p className="text-xl font-bold text-cyan-700">{formatEUR(monthlyMortgage, locale)}</p>
              </div>
              <div className="bg-white rounded-2xl shadow p-4 text-center">
                <p className="text-xs text-gray-500 mb-1">{t.summaryTotalInterest}</p>
                <p className="text-xl font-bold text-gray-800">{formatEUR(finalData.totalInterestPaid, locale)}</p>
              </div>
              <div className="bg-white rounded-2xl shadow p-4 text-center">
                <p className="text-xs text-gray-500 mb-1">{t.summaryHomeValue} ({termYears}{lang === 'es' ? 'a' : 'y'})</p>
                <p className="text-xl font-bold text-emerald-600">{formatEUR(finalData.homeValue, locale)}</p>
              </div>
              <div className="bg-white rounded-2xl shadow p-4 text-center">
                <p className="text-xs text-gray-500 mb-1 inline-flex items-center gap-1 justify-center">
                  {t.summaryNetEquity} ({termYears}{lang === 'es' ? 'a' : 'y'})
                  <InfoTip content={t.summaryNetEquityInfo} side="bottom" />
                </p>
                <p className="text-xl font-bold text-cyan-700">{formatEUR(finalData.netWorthBuy, locale)}</p>
              </div>
            </div>
          )}

          {/* ── Exit Analysis ── */}
          {exitData && (
            <div className="space-y-4">
              <h2 className="font-semibold text-lg">{t.exitTitle} {clampedExitYear}</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Buy side */}
                <div className="bg-white rounded-2xl shadow p-4">
                  <h3 className="font-semibold text-cyan-700 mb-3">{t.buySection}</h3>
                  <div className="text-sm space-y-2">
                    <Row label={t.salePrice} value={formatEUR(exitData.salePrice, locale)} />
                    <Row label={t.sellingCostsLabel} value={`-${formatEUR(exitData.sellingCosts, locale)}`} dim />
                    <Row label={t.loanPayoff} value={`-${formatEUR(exitData.remainingMortgage, locale)}`} dim />
                    {exitData.buyerPortfolio > 0 && (
                      <>
                        <Row label={t.monthlySavings} value={`${formatEUR(Math.max(0, exitData.currentMonthlyRent - exitData.monthlyBuyCost), locale)}/m`} />
                        <Row label={t.portfolioValue} value={formatEUR(exitData.buyerPortfolio, locale)} />
                      </>
                    )}
                    <Row label={t.capGainsTaxBuy} value={formatEUR(exitData.buyTax ? -exitData.buyTax : 0, locale)} dim />
                    {exitData.fullReinvestment && <p className="text-xs text-gray-500">{t.saleGainExempt}</p>}
                    <hr className="border-gray-200" />
                    <Row label={t.grossProceeds} value={formatEUR(exitData.netWorthBuy, locale)} bold
                      highlight={exitData.netWorthBuy >= 0 ? 'green' : 'red'} />
                    <hr className="border-gray-200" />
                    <p className="text-xs text-gray-500 font-medium mt-1">{lang === 'es' ? 'Costes acumulados' : 'Cumulative costs'}</p>
                    <Row label={t.downPaymentOut} value={formatEUR(downPayment, locale)} dim small />
                    <Row label={t.purchaseTaxesPaid} value={formatEUR(purchaseTax + notaryCost, locale)} dim small />
                    <Row label={t.totalInterestPaid} value={formatEUR(exitData.totalInterestPaid, locale)} dim small />
                    <Row label={t.totalOwnership} value={formatEUR(exitData.totalOwnershipCosts, locale)} dim small />
                  </div>
                </div>

                {/* Rent side */}
                <div className="bg-white rounded-2xl shadow p-4">
                  <h3 className="font-semibold text-emerald-600 mb-3">{t.rentSection}</h3>
                  <div className="text-sm space-y-2">
                    <Row label={<span className="inline-flex items-center gap-1">{t.initialInvestment}<InfoTip content={t.initialInvestmentInfo} /></span>}
                      value={formatEUR(totalUpfront, locale)} />
                    <Row label={<span className="inline-flex items-center gap-1">{t.monthlySavings}<InfoTip content={t.monthlySavingsInfo} /></span>}
                      value={`${formatEUR(Math.max(0, exitData.monthlyBuyCost - exitData.currentMonthlyRent), locale)}/m`} />
                    <Row label={t.portfolioValue} value={formatEUR(exitData.portfolioValue, locale)} />
                    <Row label={t.totalRentPaid} value={formatEUR(exitData.totalRentPaid, locale)} dim />
                    <Row label={t.capGainsTaxRent} value={`-${formatEUR(exitData.capitalGainsTaxRent, locale)}`} dim />
                    <hr className="border-gray-200" />
                    <Row label={t.netPortfolio} value={formatEUR(exitData.netPortfolioAfterTax, locale)} bold
                      highlight={exitData.netPortfolioAfterTax >= 0 ? 'green' : 'red'} />
                    <hr className="border-gray-200" />
                    <p className="text-xs text-gray-500 font-medium mt-1">{t.monthlyBuyCostLabel} vs {t.monthlyRentLabel}</p>
                    <Row label={t.monthlyBuyCostLabel} value={formatEUR(exitData.monthlyBuyCost, locale)} dim small />
                    <Row label={t.monthlyRentLabel} value={formatEUR(exitData.currentMonthlyRent, locale)} dim small />
                  </div>
                </div>
              </div>

              {/* Head-to-head */}
              <div className={`rounded-2xl shadow px-6 pt-3 pb-5 text-center ${exitData.buyAdvantage >= 0 ? 'bg-cyan-50 border-2 border-cyan-300' : 'bg-emerald-50 border-2 border-emerald-300'}`}>
                <h3 className="comparison-dark-label font-semibold text-gray-700 mb-1">{t.comparison} &mdash; {t.atYear} {clampedExitYear}</h3>
                <p className={`text-2xl font-extrabold mb-3 ${exitData.buyAdvantage >= 0 ? 'text-cyan-700' : 'text-emerald-600'}`}>
                  {comparisonLabel}
                </p>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="comparison-dark-label text-xs text-gray-500">{t.grossProceeds}</p>
                    <p className="font-bold text-cyan-700">{formatEUR(exitData.netWorthBuy, locale)}</p>
                  </div>
                  <div>
                    <p className="comparison-dark-label text-xs text-gray-500 mb-1">{lang === 'es' ? 'Diferencia' : 'Difference'}</p>
                    <p className={`text-2xl font-extrabold ${exitData.buyAdvantage >= 0 ? 'text-cyan-700' : 'text-emerald-600'}`}>
                      {exitData.buyAdvantage >= 0 ? '+' : '-'}{formatEUR(Math.abs(exitData.buyAdvantage), locale)}
                    </p>
                  </div>
                  <div>
                    <p className="comparison-dark-label text-xs text-gray-500">{t.netPortfolio}</p>
                    <p className="font-bold text-emerald-600">{formatEUR(exitData.netPortfolioAfterTax, locale)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Notes ── */}
          <details {...panelProps('notes')} className="text-xs text-gray-600 leading-relaxed">
            <summary>{t.notesTitle}</summary>
            <ul className="list-disc ml-5 space-y-1">
              {notesArr.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
              <li><a className="underline" href="https://www.hacienda.gob.es/es-ES/Areas%20Tematicas/Financiacion%20Autonomica/Paginas/Tributacion-Autonomica-2026.aspx">{lang === 'es' ? 'Hacienda: tributación autonómica 2026' : 'Spanish Treasury: 2026 regional taxes'}</a></li>
            </ul>
          </details>

          {/* ── Footer ── */}
          <div className="text-base md:text-lg text-gray-500 mt-6">
            &copy; David Gonzalez, si quieres saber más sobre mí, visita{' '}
            <a href="https://dragner.net" className="text-cyan-600 hover:underline" target="_blank" rel="noreferrer">dragner.net</a>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Small helper components ────────────────────────────────────

function Row({ label, value, bold, dim, small, highlight }: {
  label: React.ReactNode; value: string;
  bold?: boolean; dim?: boolean; small?: boolean;
  highlight?: 'green' | 'red';
}) {
  return (
    <div className={`flex justify-between items-center ${small ? 'text-xs' : ''} ${dim ? 'text-gray-500' : ''}`}>
      <span>{label}</span>
      <span className={[
        bold ? 'font-bold text-base' : 'font-medium',
        highlight === 'green' ? 'text-emerald-600' : highlight === 'red' ? 'text-red-500' : '',
      ].join(' ')}>
        {value}
      </span>
    </div>
  );
}
