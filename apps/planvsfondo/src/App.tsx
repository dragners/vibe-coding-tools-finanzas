import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  contributionLimits, fvAnnuity, liquidation, pensionNetIncome, REGIONS,
  simulateWithdrawals, WITHDRAWALS, contributionTaxSaving,
} from "./calculations";
import type { PlanType, RegionKey } from "./calculations";

// Sanitize HTML by allowing only safe tags: br, strong, em, a
const sanitizeHtml = (html: string): string => {
  const div = document.createElement('div');
  div.innerHTML = html;

  const allowedTags = ['BR', 'STRONG', 'EM', 'A', 'B', 'I'];
  const walkNode = (node: Node): void => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;
      if (!allowedTags.includes(element.tagName)) {
        // Replace disallowed element with its text content
        const textNode = document.createTextNode(element.textContent || '');
        element.replaceWith(textNode);
        return;
      }
      // For anchor tags, ensure href doesn't contain javascript:
      if (element.tagName === 'A') {
        const href = element.getAttribute('href') || '';
        if (href.toLowerCase().startsWith('javascript:') || href.toLowerCase().startsWith('data:')) {
          element.removeAttribute('href');
        }
      }
      // Recursively check children
      Array.from(element.childNodes).forEach(walkNode);
    }
  };

  Array.from(div.childNodes).forEach(walkNode);
  return div.innerHTML;
};

const LANG_STORAGE_KEY = "finanzas.lang";
const THEME_STORAGE_KEY = "finanzas.theme";
type ThemeMode = "light" | "dark";

const getStoredLang = (): "es" | "en" => {
  if (typeof window === "undefined") {
    return "es";
  }
  const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
  return stored === "en" ? "en" : "es";
};

const getStoredThemeChoice = (): ThemeMode | null => {
  if (typeof window === "undefined") {
    return null;
  }
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === "light" || stored === "dark" ? stored : null;
};

const resolveTheme = (themeChoice: ThemeMode | null): ThemeMode => {
  if (themeChoice) {
    return themeChoice;
  }
  if (typeof window === "undefined") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const fmtEUR = (n: number, locale: string) => n.toLocaleString(locale, {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const formatDuration = (months: number, lang: 'es' | 'en') => {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return lang === 'es' ? `${y} años ${m} meses` : `${y} years ${m} months`;
};
const parseNum = (s: string | number): number => {
  if (typeof s === 'number') return isFinite(s) ? s : 0;
  if (!s) return 0;
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const clampYearsInput = (value: string) => {
  if (value.trim() === "") return "";
  const n = Math.floor(parseNum(value));
  if (!Number.isFinite(n)) return "";
  return String(Math.min(67, Math.max(0, n)));
};
function InfoTip({ text, className = "", lang }: { text: string; className?: string; lang: 'es' | 'en' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('click', onDocClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onDocClick);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return (
    <span ref={ref} className={`relative inline-block ${className}`}>
      <button
        type="button"
        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-gray-600 leading-none focus:outline-none focus:ring-2 focus:ring-cyan-500"
        aria-label={lang === 'es' ? 'Más información' : 'More info'}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        ⓘ
      </button>
      {open && (
        <div role="tooltip" className="absolute z-20 mt-2 w-64 max-w-[80vw] rounded-lg border border-gray-200 bg-white p-2 text-xs text-gray-700 shadow-lg right-0">
          {text}
        </div>
      )}
    </span>
  );
}

const TEXTS = {
  es: {
    back: "Volver a Inicio",
    title: "Plan de pensiones o fondo",
    intro: "Compara el valor a la jubilación y el importe neto de los rescates de un <b>plan de pensiones</b> y un <b>fondo de inversión</b> con el IRPF de 2026.",
    region: "Comunidad Autónoma",
    salary: "Salario bruto anual actual",
    selfEmployedIncome: "Rendimiento neto anual de la actividad",
    yearsToRetire: "Años hasta jubilación",
    planType: "Tipo de plan de pensiones",
    individual: "Individual",
    selfEmployed: "Empleo para autónomos (elegible)",
    employment: "Empleo (con contribución empresarial)",
    annualContribution: "Aportación anual",
    annualContributionTip: "Tope anual de 1.500 € en el plan individual, 5.750 € con un plan elegible para autónomos y hasta 10.000 € en empleo. En empleo, introduce la suma admisible de las aportaciones de empresa y trabajador según el art. 52 de la Ley del IRPF e incluye la contribución empresarial imputada en el salario bruto. Para autónomos, indica el rendimiento neto fiscal tras gastos y reducciones de actividad.",
    expectedReturn: "Rentabilidad anual esperada",
    expectedPublicPension: "Pensión pública prevista (bruto anual)",
    reinvestLabel: "¿Reinvertir el ahorro anual de IRPF en un fondo de inversión?",
    reinvestTip: "El ahorro de IRPF se invierte al cierre del mismo año con la misma rentabilidad que el fondo comparado. Los rescates combinados se reparten según el saldo de cada inversión.",
    no: "No",
    yes: "Sí",
    pensionNetPrev: "Pensión pública neta prevista:",
    effectiveSavingRate: "Ahorro efectivo sobre la aportación:",
    annualIRPFSaving: "Ahorro IRPF anual por aportar al plan:",
    shareLink: "Compartir",
    linkReady: "Enlace listo para compartir",
    linkCopied: "Enlace copiado",
    retirementValue: "Valor a la jubilación",
    planPlusFund: "Plan de pensiones + Fondo (ahorro IRPF)",
    planOnly: "Plan de pensiones",
    fundInvestment: "Fondo de inversión",
    totalInvested: "Total invertido:",
    totalIRPFSaved: "Total ahorro IRPF (no reinvertido):",
    detailBruto: "Detalle bruto:",
    detailInvertido: "Detalle invertido:",
    plan: "Plan",
    fund: "Fondo",
    fundIRPF: "Fondo (ahorro IRPF)",
    withdrawalsDuration: "Rescates y duración del capital",
    scenario: "Escenario",
    totalNet: "Neto Total",
    totalNetTip: "Suma del neto cobrado de las inversiones durante el periodo simulado. Excluye la pensión pública.",
    totalTaxes: "Impuestos Totales",
    totalTaxesTip: "IRPF adicional provocado por las retiradas respecto a cobrar solo la pensión pública.",
    duration: "Duración",
    remainingCapital: "Saldo al final:",
    grossAnnual: "Bruto del primer año",
    grossAnnualTip: "Bruto retirado en el primer año de jubilación. Puede variar en los siguientes años por la rentabilidad, la fiscalidad y el saldo disponible.",
    withdraw: "Retirar",
    netPerYear: "netos al año",
    totalNetWithPension: "Neto con pensión el primer año:",
    totalWithdrawal: "Rescate total",
    notesTitle: "Notas y supuestos:",
    notes1: "Cada escenario fija un objetivo anual neto. La duración en meses expresa cuántos meses de ese objetivo cubren los cobros, prorrateando los cobros que quedan por debajo del objetivo.",
    notes2: "A igualdad de importe invertido, el ahorro fiscal del plan es la diferencia entre las cuotas con y sin la reducción. La reducción del año queda limitada por el importe admisible, el 30 % de los rendimientos netos del trabajo y actividades económicas y la base imponible general disponible. El ahorro sin reinvertir se muestra por separado.",
    notes3: "Las aportaciones y los rescates periódicos se hacen al cierre de cada año, tras aplicar la rentabilidad. El rescate total se calcula al llegar a la jubilación.",
    notes4: "La simulación de retiros abarca hasta 35 años. Si queda capital al llegar a ese límite, se indica el saldo pendiente.",
    notes5: "Se mantienen las escalas de IRPF de 2026 durante toda la simulación. Se asume declaración individual, sin cargas familiares, en una de las 15 comunidades incluidas, con jubilación a los 67 años. El salario se modela con cotizaciones estimadas de un contrato indefinido en el Régimen General. Se aplican las reducciones generales del trabajo, los mínimos personales y la deducción por rentas bajas del trabajo cuando procede.",
    notes6: "El rescate del plan se suma a la pensión como rendimiento del trabajo. El fondo tributa en la base del ahorro (19 %, 21 %, 23 %, 27 % y 30 %) por la ganancia de las participaciones más antiguas vendidas (FIFO). Se supone que no hay otras rentas, deducciones particulares, aportaciones antiguas con reducción transitoria ni cambios de residencia.",
    legalSources: "Fuentes fiscales",
    footer: "© David Gonzalez, si quieres saber más sobre mí, visita",
    moreInfo: "Más información",
    langES: "ES",
    langEN: "EN",
  },
  en: {
    back: "Back to Home",
    title: "Pension Plan vs Fund Calculator",
    intro: "Compare the value at retirement and the net withdrawals from a <b>pension plan</b> and an <b>investment fund</b> using Spain’s 2026 income tax rules.",
    region: "Autonomous Community",
    salary: "Current gross annual salary",
    selfEmployedIncome: "Annual net business income",
    yearsToRetire: "Years until retirement",
    planType: "Pension plan type",
    individual: "Individual",
    selfEmployed: "Eligible self-employed plan",
    employment: "Workplace plan (with employer contribution)",
    annualContribution: "Annual contribution",
    annualContributionTip: "The annual cap is €1,500 for individual plans, €5,750 with an eligible self-employed plan and up to €10,000 for workplace plans. For workplace plans, enter the eligible total of employer and employee contributions under Article 52 and include the assigned employer contribution in gross salary. If self-employed, enter net taxable business income after expenses and business income deductions.",
    expectedReturn: "Expected annual return",
    expectedPublicPension: "Expected public pension (gross annual)",
    reinvestLabel: "Reinvest the annual income tax saving in an investment fund?",
    reinvestTip: "Tax savings are invested at the end of the same year at the same return as the comparison fund. Combined withdrawals are split in proportion to each investment balance.",
    no: "No",
    yes: "Yes",
    pensionNetPrev: "Expected net public pension:",
    effectiveSavingRate: "Effective saving on the contribution:",
    annualIRPFSaving: "Annual income tax saving from plan contribution:",
    shareLink: "Share",
    linkReady: "Link ready to share",
    linkCopied: "Link copied",
    retirementValue: "Value at retirement",
    planPlusFund: "Pension plan + Fund (tax saving)",
    planOnly: "Pension plan",
    fundInvestment: "Investment fund",
    totalInvested: "Total invested:",
    totalIRPFSaved: "Total income tax saved (not reinvested):",
    detailBruto: "Gross detail:",
    detailInvertido: "Invested detail:",
    plan: "Plan",
    fund: "Fund",
    fundIRPF: "Fund (tax saving)",
    withdrawalsDuration: "Withdrawals and capital duration",
    scenario: "Scenario",
    totalNet: "Total Net",
    totalNetTip: "Total net proceeds from the investments during the simulation period. Excludes the state pension.",
    totalTaxes: "Total Taxes",
    totalTaxesTip: "Additional income tax triggered by withdrawals compared with receiving the state pension alone.",
    duration: "Duration",
    remainingCapital: "Closing balance:",
    grossAnnual: "First-year gross",
    grossAnnualTip: "Gross amount withdrawn in the first year of retirement. Later years can differ based on returns, tax and the balance available.",
    withdraw: "Withdraw",
    netPerYear: "net per year",
    totalNetWithPension: "First-year net with pension:",
    totalWithdrawal: "Lump sum withdrawal",
    notesTitle: "Notes and assumptions:",
    notes1: "Each scenario sets an annual net income target. The duration in months shows how much of that target the proceeds cover, with payments below the target prorated.",
    notes2: "Both investments start with the same annual contribution. Pension plan tax savings are the difference between tax with and without the reduction. The amount deductible that year is limited by the eligible contribution, 30% of net employment and business income, and the available general taxable base. Tax savings that are kept outside the investments appear separately.",
    notes3: "Contributions and regular withdrawals take place at year-end after applying the annual return. Lump-sum withdrawals take place at retirement.",
    notes4: "Regular withdrawals are simulated for up to 35 years. Any capital remaining at the end of that period is shown as a closing balance.",
    notes5: "The simulation uses the 2026 income tax scales throughout. It assumes an individual tax return, no dependants, residence in one of the 15 regions listed, and retirement at 67. Salary uses estimated social security contributions for a permanent employee under the general scheme. Standard employment relief, personal allowances and the low-income employment tax credit apply where eligible.",
    notes6: "Plan withdrawals are added to the state pension as employment income. The fund is taxed at savings rates (19%, 21%, 23%, 27% and 30%) on realized gains from the oldest units sold first (FIFO). The simulation assumes no other income, individual deductions, legacy contributions eligible for transitional relief or changes in residence.",
    legalSources: "Tax sources",
    footer: "© David Gonzalez, if you want to know more about me, visit",
    moreInfo: "More info",
    langES: "ES",
    langEN: "EN",
  }
} as const;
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

export default function App() {
  const [lang, setLang] = useState<'es' | 'en'>(getStoredLang);
  const [themeChoice, setThemeChoice] = useState<ThemeMode | null>(getStoredThemeChoice);
  const [planType, setPlanType] = useState<PlanType>("individual");
  const [businessIncomeInput, setBusinessIncomeInput] = useState("45000");
  const [salaryInput, setSalaryInput] = useState("45000");
  const [yearsInput, setYearsInput] = useState("25");
  const [annualContributionInput, setAnnualContributionInput] = useState("1500");
  const [tir, setTir] = useState(5); // %
  const [pensionInput, setPensionInput] = useState("22000");
  const [reinvestSavings, setReinvestSavings] = useState(false);
  const [region, setRegion] = useState<RegionKey>("Cataluña");
  const [shareUrl, setShareUrl] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const t = TEXTS[lang];
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const activeTheme = resolveTheme(themeChoice);
  const label = (spanish: string, english: string) => lang === "es" ? spanish : english;
  const [allOpen, setAllOpen] = useState(false);
  const toggleAll = () => setAllOpen(open => !open);
  const [annualWithdrawal, setAnnualWithdrawal] = useState(0);
  const fmt = (n: number) => fmtEUR(n, locale);
  const fmtDur = (months: number) => formatDuration(months, lang);
  const hasLoadedParams = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    }
  }, [lang]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const resolved = themeChoice ?? (media.matches ? "dark" : "light");
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
    };
    applyTheme();
    if (themeChoice !== null) {
      return;
    }
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [themeChoice]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (themeChoice) {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeChoice);
    } else {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    }
  }, [themeChoice]);

  useEffect(() => {
    if (typeof window === "undefined" || hasLoadedParams.current) return;
    hasLoadedParams.current = true;
    const params = new URLSearchParams(window.location.search);
    const withdrawalParam = Number(params.get("withdrawal"));
    if (WITHDRAWALS.some(amount => amount === withdrawalParam)) setAnnualWithdrawal(withdrawalParam);
    const urlLang = params.get("lang");
    if (urlLang === "es" || urlLang === "en") {
      setLang(urlLang);
    }
    const regionParam = params.get("region");
    if (regionParam && REGIONS.includes(regionParam as RegionKey)) {
      setRegion(regionParam as RegionKey);
    }
    const salaryParam = params.get("salary");
    if (salaryParam !== null && salaryParam !== "") {
      setSalaryInput(salaryParam);
    }
    const yearsParam = params.get("years");
    if (yearsParam !== null && yearsParam !== "") {
      setYearsInput(clampYearsInput(yearsParam));
    }
    const contribParam = params.get("contrib");
    if (contribParam !== null && contribParam !== "") {
      setAnnualContributionInput(contribParam);
    }
    const typeParam = params.get("planType");
    if (typeParam === "individual" || typeParam === "selfEmployed" || typeParam === "employment") {
      setPlanType(typeParam);
    } else if (parseNum(contribParam ?? "") > contributionLimits.individual) {
      // Older shared links used the workplace-plan limit for contributions over €1,500.
      setPlanType("employment");
    }
    const businessIncome = params.get("businessIncome");
    if (businessIncome !== null) setBusinessIncomeInput(businessIncome);
    const tirParam = params.get("tir");
    if (tirParam !== null && tirParam !== "") {
      const parsed = Number(tirParam);
      if (Number.isFinite(parsed)) {
        setTir(Math.min(25, Math.max(0, parsed)));
      }
    }
    const pensionParam = params.get("pension");
    if (pensionParam !== null && pensionParam !== "") {
      setPensionInput(pensionParam);
    }
    const reinvestParam = params.get("reinvest");
    if (reinvestParam !== null && reinvestParam !== "") {
      setReinvestSavings(reinvestParam === "1" || reinvestParam === "true");
    }
  }, []);
  const buildShareUrl = () => {
    if (typeof window === "undefined") return "";
    const url = new URL(window.location.href);
    url.searchParams.set("lang", lang);
    if (annualWithdrawal) url.searchParams.set("withdrawal", String(annualWithdrawal));
    else url.searchParams.delete("withdrawal");
    url.searchParams.set("region", region);
    url.searchParams.set("salary", salaryInput);
    url.searchParams.set("planType", planType);
    if (planType === "selfEmployed") url.searchParams.set("businessIncome", businessIncomeInput);
    else url.searchParams.delete("businessIncome");
    url.searchParams.set("years", yearsInput);
    url.searchParams.set("contrib", annualContributionInput);
    url.searchParams.set("tir", String(tir));
    url.searchParams.set("pension", pensionInput);
    url.searchParams.set("reinvest", reinvestSavings ? "1" : "0");
    return url.toString();
  };
  const handleShareLink = async () => {
    const url = buildShareUrl();
    setShareUrl(url);
    if (!url) return;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setShareStatus(t.linkCopied);
        return;
      } catch {
        setShareStatus(t.linkReady);
        return;
      }
    }
    setShareStatus(t.linkReady);
  };
  const incomeInput = planType === "selfEmployed" ? businessIncomeInput : salaryInput;
  const income = Math.max(0, parseNum(incomeInput));
  const years = Number(clampYearsInput(yearsInput));
  const pension = Math.max(0, parseNum(pensionInput));
  const pensionNet = pensionNetIncome(pension, region);
  const rate = tir / 100;
  const contributionLimit = contributionLimits[planType];
  const contribution = Math.min(contributionLimit, Math.max(0, parseNum(annualContributionInput)));
  const planFV = fvAnnuity(contribution, rate, years);
  const fundFV = planFV;
  const fundCost = contribution * years;
  const planCost = fundCost;
  const annualIRPFSaving = contributionTaxSaving(income, contribution, region, planType);
  const totalIRPFSaved = annualIRPFSaving * years;
  const reinvestContribution = reinvestSavings ? annualIRPFSaving : 0;
  const reinvestFV = fvAnnuity(reinvestContribution, rate, years);
  const reinvestCost = reinvestContribution * years;
  const planLump = liquidation(planFV, reinvestFV, reinvestCost, pension, region);
  const fundLump = liquidation(0, fundFV, fundCost, pension, region);
  const scenarios = useMemo(() => {
    const common = { pension, region, rate, contributionYears: years };
    return WITHDRAWALS.map(targetNet => ({
      targetNet,
      plan: simulateWithdrawals({ ...common, targetNet, startPlan: planFV, fundContribution: reinvestContribution }),
      fund: simulateWithdrawals({ ...common, targetNet, startPlan: 0, fundContribution: contribution }),
    }));
  }, [pension, region, rate, years, planFV, reinvestContribution, contribution]);

  const renderDuration = ({ months, remainingCapital }: (typeof scenarios)[number]["plan"]) => (
    <>
      {fmtDur(months)}
      {remainingCapital >= 0.01 && <div className="text-xs text-gray-500">{t.remainingCapital} {fmt(remainingCapital)}</div>}
    </>
  );

  const selected = scenarios.find(row => row.targetNet === annualWithdrawal);
  const withdrawals = selected ? [selected.plan, selected.fund] : [planLump, fundLump];
  const difference = withdrawals[0].totalNet - withdrawals[1].totalNet;
  const maxGross = Math.max(1, ...withdrawals.map(row => row.totalTax + row.totalNet));

  return (
    <div className="screen">
      <div className="topbar bg-white/80 backdrop-blur border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-600 hover:text-cyan-700 hover:underline"
          >
            <span aria-hidden>←</span>
            {t.back}
          </a>
          <div className="flex items-center gap-2">
            <div
              className="inline-flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm"
              role="group"
              aria-label={lang === "es" ? "Selector de tema" : "Theme switcher"}
            >
              <button
                type="button"
                onClick={() => setThemeChoice("light")}
                aria-label={lang === "es" ? "Tema claro" : "Light theme"}
                aria-pressed={activeTheme === "light"}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                  activeTheme === "light" ? "bg-cyan-600 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <SunIcon />
              </button>
              <button
                type="button"
                onClick={() => setThemeChoice("dark")}
                aria-label={lang === "es" ? "Tema oscuro" : "Dark theme"}
                aria-pressed={activeTheme === "dark"}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                  activeTheme === "dark" ? "bg-cyan-600 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <MoonIcon />
              </button>
            </div>
            <div className="inline-flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm" role="group" aria-label="Language">
              <button
                type="button"
                onClick={() => setLang("es")}
                aria-pressed={lang === "es"}
                className={`inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                  lang === "es" ? "bg-cyan-600 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {t.langES}
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={`inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                  lang === "en" ? "bg-cyan-600 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {t.langEN}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="page">
        <div className="heading">
          <h1>{t.title}</h1>
          <button type="button" className="expand" onClick={toggleAll} aria-expanded={allOpen}>
            {allOpen ? label("Contraer detalles", "Collapse details") : label("Mostrar todo", "Expand all")}
          </button>
        </div>
        <p
          className="text-sm md:text-base text-gray-700 mb-6 mt-2"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.intro) }}
        />
        <div className="grid grid-cols-1 gap-6">
          <div className="calculator">
            <div className="space-y-4">
              <div className="bg-white rounded-2xl shadow p-4 space-y-3">
                <h2>{label("Situación fiscal", "Tax profile")}</h2>
                <div>
                  <label className="block text-sm">{t.region}</label>
                  <select
                    className="w-full border rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 focus-visible:outline-none"
                    aria-label={t.region}
                    value={region}
                    onChange={(e) => setRegion(e.target.value as RegionKey)}
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm" htmlFor="plan-income">
                    {planType === "selfEmployed" ? t.selfEmployedIncome : t.salary}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      className="w-full border rounded-xl p-2 pr-10 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 focus-visible:outline-none"
                      id="plan-income"
                      value={incomeInput}
                      onChange={(e) =>
                        (planType === "selfEmployed" ? setBusinessIncomeInput : setSalaryInput)(e.target.value)
                      }
                      min={0}
                      step={1000}
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none">
                      €
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm">{t.yearsToRetire}</label>
                  <input
                    type="number"
                    className="w-full border rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 focus-visible:outline-none"
                    aria-label={t.yearsToRetire}
                    value={yearsInput}
                    onChange={(e) => setYearsInput(clampYearsInput(e.target.value))}
                    min={0}
                    max={67}
                  />
                </div>
                <div>
                  <label className="block text-sm" htmlFor="plan-type">
                    {t.planType}
                  </label>
                  <select
                    id="plan-type"
                    className="w-full border rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    value={planType}
                    onChange={(e) => {
                      const type = e.target.value as PlanType;
                      setPlanType(type);
                      if (contribution > contributionLimits[type])
                        setAnnualContributionInput(String(contributionLimits[type]));
                    }}
                  >
                    <option value="individual">{t.individual}</option>
                    <option value="selfEmployed">{t.selfEmployed}</option>
                    <option value="employment">{t.employment}</option>
                  </select>
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow p-4 space-y-3">
                <h2>{label("Aportaciones", "Contributions")}</h2>
                <div>
                  <label className="block text-sm">
                    {t.annualContribution} (≤ {fmt(contributionLimit)}){" "}
                    <InfoTip lang={lang} className="ml-1 align-middle" text={t.annualContributionTip} />
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      className="w-full border rounded-xl p-2 pr-10 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 focus-visible:outline-none"
                      aria-label={t.annualContribution}
                      value={annualContributionInput}
                      onChange={(e) => setAnnualContributionInput(e.target.value)}
                      min={0}
                      max={contributionLimit}
                      onBlur={() => setAnnualContributionInput(String(contribution))}
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none">
                      €
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm">
                    {t.expectedReturn}: {tir}%
                  </label>
                  <input
                    type="range"
                    className="w-full accent-cyan-600"
                    min={0}
                    max={25}
                    step={0.1}
                    aria-label={t.expectedReturn}
                    value={tir}
                    onChange={(e) => setTir(Number(e.target.value))}
                  />
                </div>
                <details open={allOpen} onToggle={(event) => setAllOpen(event.currentTarget.open)}>
                  <summary className="cursor-pointer">
                    {t.expectedPublicPension} · {fmt(pension)}
                  </summary>
                  <div className="space-y-3 pt-3">
                    <div>
                      <label className="block text-sm">{t.expectedPublicPension}</label>
                      <div className="relative">
                        <input
                          type="number"
                          className="w-full border rounded-xl p-2 pr-10 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 focus-visible:outline-none"
                          aria-label={t.expectedPublicPension}
                          value={pensionInput}
                          onChange={(e) => setPensionInput(e.target.value)}
                          min={0}
                          step={500}
                        />
                        <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none">
                          €
                        </span>
                      </div>
                    </div>
                  </div>
                </details>{" "}
                <div>
                  <label className="block text-sm mb-2">
                    {t.reinvestLabel} <InfoTip lang={lang} className="ml-1 align-middle" text={t.reinvestTip} />
                  </label>
                  <div
                    className="inline-flex gap-1 rounded-xl border border-gray-200 bg-white p-1"
                    role="radiogroup"
                    aria-label={t.reinvestLabel}
                  >
                    <label className="cursor-pointer">
                      <input
                        type="radio"
                        name="reinv"
                        value="no"
                        className="sr-only peer"
                        checked={!reinvestSavings}
                        onChange={() => setReinvestSavings(false)}
                      />
                      <span className="px-3 py-1.5 text-sm rounded-lg block select-none text-gray-700 peer-checked:bg-cyan-600 peer-checked:text-white">
                        {t.no}
                      </span>
                    </label>
                    <label className="cursor-pointer">
                      <input
                        type="radio"
                        name="reinv"
                        value="si"
                        className="sr-only peer"
                        checked={reinvestSavings}
                        onChange={() => setReinvestSavings(true)}
                      />
                      <span className="px-3 py-1.5 text-sm rounded-lg block select-none text-gray-700 peer-checked:bg-cyan-600 peer-checked:text-white">
                        {t.yes}
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
            <aside className="space-y-4">
              <div className="result" aria-live="polite">
                {label("Diferencia neta cobrada", "Difference in net withdrawals")}
                <strong>{fmt(Math.abs(difference))}</strong>
                {Math.round(Math.abs(difference)) === 0
                  ? label("Empate", "Tie")
                  : difference > 0
                    ? label(reinvestSavings ? "A favor del plan con reinversión" : "A favor del plan",
                            reinvestSavings ? "Plan with reinvestment leads" : "Pension plan leads")
                    : label("A favor del fondo", "Investment fund leads")}
              </div>
              <div className="bg-white rounded-2xl shadow p-4 space-y-3">
                <h2>{label("Modalidad de rescate", "Withdrawal method")}</h2>
                <select
                  className="w-full border p-2 rounded-xl"
                  aria-label={t.scenario}
                  value={annualWithdrawal}
                  onChange={(e) => setAnnualWithdrawal(Number(e.target.value))}
                >
                  <option value={0}>{t.totalWithdrawal}</option>
                  {WITHDRAWALS.map((w) => (
                    <option key={w} value={w}>
                      {fmt(w)} {t.netPerYear}
                    </option>
                  ))}
                </select>
                {withdrawals.map((r, j) => (
                  <div className="withdrawal" key={j}>
                    <b>{j ? t.fundInvestment : reinvestSavings ? t.planPlusFund : t.planOnly}</b>
                    <strong>
                      {fmt(r.totalNet)} {label("netos", "net")}
                    </strong>
                    <div className="bar" aria-hidden="true">
                      <i style={{ width: (100 * r.totalNet) / maxGross + "%" }} />
                      <i className="tax" style={{ width: (100 * r.totalTax) / maxGross + "%" }} />
                    </div>
                    <div>
                      {label("Bruto", "Gross")} {fmt(r.totalNet + r.totalTax)} · {t.totalTaxes} {fmt(r.totalTax)}
                    </div>
                    {"months" in r && (
                      <div>
                        {t.duration} {renderDuration(r)}
                      </div>
                    )}
                  </div>
                ))}
                <div className="highlight">
                  <div className="text-sm">
                    <div className="space-y-2">
                      <div>
                        {t.pensionNetPrev}{" "}
                        <span className="font-semibold text-gray-900 text-base md:text-lg">{fmt(pensionNet)}</span>
                      </div>
                      <div>
                        {t.effectiveSavingRate}{" "}
                        <span className="font-semibold text-gray-900 text-base md:text-lg">
                          {(contribution > 0 ? annualIRPFSaving / contribution : 0).toLocaleString(locale, {
                            style: "percent",
                            maximumFractionDigits: 1,
                          })}
                        </span>
                      </div>
                      <div>
                        {t.annualIRPFSaving}{" "}
                        <span className="font-semibold text-gray-900 text-base md:text-lg">
                          {fmt(annualIRPFSaving)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleShareLink}
                    className="px-3 py-1.5 text-sm rounded-lg border border-cyan-600 text-cyan-700 hover:bg-cyan-50"
                  >
                    {t.shareLink}
                  </button>
                  {shareUrl ? (
                    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        {t.linkReady}
                      </p>
                      <div className="mt-3 flex flex-1 flex-wrap items-center gap-3">
                        <input
                          type="text"
                          readOnly
                          value={shareUrl}
                          className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-slate-700 shadow-sm"
                        />
                        {shareStatus === t.linkCopied ? (
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                            {t.linkCopied}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </aside>
          </div>
          <div className="space-y-6">
            <h2 className="text-xl md:text-2xl font-bold">{t.retirementValue}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="bg-white rounded-2xl shadow p-4">
                <div className="text-base font-semibold text-gray-700">{reinvestSavings ? t.planPlusFund : t.planOnly}</div>
                <div className="text-xl font-bold">{fmt(planFV + reinvestFV)}</div>
                <div className="mt-2 text-sm">{t.totalInvested} <b>{fmt(planCost + reinvestCost)}</b></div>
                {reinvestSavings ? (
                  <>
                    <div className="text-xs text-gray-500 mt-2">{t.detailBruto} {t.plan} {fmt(planFV)} · {t.fundIRPF} {fmt(reinvestFV)}</div>
                    <div className="text-xs text-gray-500">{t.detailInvertido} {t.plan} {fmt(planCost)} · {t.fundIRPF} {fmt(reinvestCost)}</div>
                  </>
                ) : (
                  <>
                    <div className="mt-1 text-sm">{t.totalIRPFSaved} <b>{fmt(totalIRPFSaved)}</b></div>
                    <div className="text-xs text-gray-500 mt-2">{t.detailBruto} {t.plan} {fmt(planFV)}</div>
                    <div className="text-xs text-gray-500">{t.detailInvertido} {t.plan} {fmt(planCost)}</div>
                  </>
                )}
              </div>

              <div className="bg-white rounded-2xl shadow p-4">
                <div className="text-base font-semibold text-gray-700">{t.fundInvestment}</div>
                <div className="text-xl font-bold">{fmt(fundFV)}</div>
                <div className="mt-2 text-sm">{t.totalInvested} <b>{fmt(fundCost)}</b></div>
                <div className="text-xs text-gray-500 mt-2">{t.detailBruto} {t.fund} {fmt(fundFV)}</div>
                <div className="text-xs text-gray-500">{t.detailInvertido} {t.fund} {fmt(fundCost)}</div>
              </div>
            </div>
            
            <div className="bg-white rounded-2xl shadow p-4">
              <h3 className="font-semibold mb-3">{t.withdrawalsDuration}</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-600">
                      <th className="py-2 pr-3">{t.scenario}</th>
                      <th className="py-2 pr-3 text-center">{t.totalNet} <InfoTip lang={lang} className="ml-1 align-middle" text={t.totalNetTip} /></th>
                      <th className="py-2 pr-3 text-center">{t.totalTaxes} <InfoTip lang={lang} className="ml-1 align-middle" text={t.totalTaxesTip} /></th>
                      <th className="py-2 pr-3 text-center">{t.duration}</th>
                      <th className="py-2 pr-3 text-center">{t.grossAnnual} <InfoTip lang={lang} className="ml-1 align-middle" text={t.grossAnnualTip} /></th>
                    </tr>
                  </thead>
                  <tbody>

                    <tr>
                      <td colSpan={5} className="plan-table-title bg-slate-200 text-slate-800 font-semibold uppercase tracking-wide py-2 px-3 rounded">
                        {reinvestSavings ? t.planPlusFund : t.planOnly}
                      </td>
                    </tr>
                    
                    {WITHDRAWALS.map((w, idx) => {
                      const ps = scenarios[idx].plan;
                      return (
                        <tr key={`plan-${w}`} className="border-t bg-gray-50">
                          <td className="py-2 pr-3">
                            <div className="font-medium">{t.withdraw} {fmt(w)} {t.netPerYear}</div>
                            <div className="text-xs text-gray-500">{t.totalNetWithPension} {fmt(pensionNet + ps.first.totalNet)}</div>
                          </td>
                          <td className="py-2 pr-3 text-center">
                            {fmt(ps.totalNet)}
                            {reinvestSavings && (
                              <span className="text-gray-500 text-xs"> ({fmt(ps.planNet)} + {fmt(ps.reinvNet)})</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-gray-600 text-center">
                            {fmt(ps.totalTax)}
                            {reinvestSavings && (
                              <span className="text-gray-500 text-xs"> ({fmt(ps.planTax)} + {fmt(ps.reinvTax)})</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-center">{renderDuration(ps)}</td>
                          <td className="py-2 pr-3 text-center">
                            {fmt(ps.first.planGross + ps.first.fundGross)}
                            {reinvestSavings && (
                              <span className="text-gray-500 text-xs"> ({fmt(ps.first.planGross)} + {fmt(ps.first.fundGross)})</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    <tr className="border-t bg-gray-50">
                      <td className="py-2 pr-3 font-medium">{t.totalWithdrawal}</td>
                      <td className="py-2 pr-3 text-center">
                        {fmt(planLump.totalNet)}
                        {reinvestSavings && (
                          <span className="text-gray-500 text-xs"> ({fmt(planLump.planNet)} + {fmt(planLump.fundNet)})</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-gray-600 text-center">
                        {fmt(planLump.totalTax)}
                        {reinvestSavings && (
                          <span className="text-gray-500 text-xs"> ({fmt(planLump.planTax)} + {fmt(planLump.fundTax)})</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-center">—</td>
                      <td className="py-2 pr-3 text-center">—</td>
                    </tr>

                    <tr>
                      <td colSpan={5} className="plan-table-title bg-slate-200 text-slate-800 font-semibold uppercase tracking-wide py-2 px-3 rounded mt-2">
                        {t.fundInvestment}
                      </td>
                    </tr>
                    {WITHDRAWALS.map((w, idx) => {
                      const fs = scenarios[idx].fund;
                      return (
                        <tr key={`fund-${w}`} className="border-t bg-white">
                          <td className="py-2 pr-3">
                            <div className="font-medium">{t.withdraw} {fmt(w)} {t.netPerYear}</div>
                            <div className="text-xs text-gray-500">{t.totalNetWithPension} {fmt(pensionNet + fs.first.totalNet)}</div>
                          </td>
                          <td className="py-2 pr-3 text-center">{fmt(fs.totalNet)}</td>
                          <td className="py-2 pr-3 text-gray-600 text-center">{fmt(fs.totalTax)}</td>
                          <td className="py-2 pr-3 text-center">{renderDuration(fs)}</td>
                          <td className="py-2 pr-3 text-center">{fmt(fs.first.fundGross)}</td>
                        </tr>
                      );
                    })}

                    <tr className="border-t bg-white">
                      <td className="py-2 pr-3 font-medium">{t.totalWithdrawal}</td>
                      <td className="py-2 pr-3 text-center">{fmt(fundLump.totalNet)}</td>
                      <td className="py-2 pr-3 text-gray-600 text-center">{fmt(fundLump.totalTax)}</td>
                      <td className="py-2 pr-3 text-center">—</td>
                      <td className="py-2 pr-3 text-center">—</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              
              <div className="text-xs text-gray-600 leading-relaxed mt-4">
                <p className="mb-2">{t.notesTitle}</p>
                <ul className="list-disc ml-5 space-y-1">
                  <li dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.notes1) }} />
                  <li dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.notes2) }} />
                  <li dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.notes3) }} />
                  <li dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.notes4) }} />
                  <li dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.notes5) }} />
                  <li dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.notes6) }} />
                  <li>
                    {t.legalSources} · <a className="underline" href="https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764">BOE</a>
                    {" · "}<a className="underline" href="https://www.hacienda.gob.es/es-ES/Areas%20Tematicas/Financiacion%20Autonomica/Paginas/Tributacion-Autonomica-2026.aspx">
                      {lang === "es" ? "Tributación autonómica 2026" : "2026 regional taxes"}
                    </a>
                  </li>
                </ul>
              </div>
              <div className="mt-6 text-sm text-gray-600">{t.footer} <a className="text-cyan-700 hover:underline" href="https://dragner.net/" target="_blank" rel="noopener"><strong>dragner.net</strong></a></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
