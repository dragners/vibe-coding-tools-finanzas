import { calculateMortgageOffer } from "./calculations";
import React, { useMemo, useState, useEffect, useRef, useId } from "react";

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

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const roundStep05 = (n: number) => Math.round(n * 20) / 20;

function formatEUR(n: number, locale: string) {
  return n.toLocaleString(locale, { style: "currency", currency: "EUR" });
}
function formatPct(n: number | null, locale: string) {
  if (n === null) return "—";
  return n.toLocaleString(locale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function toComma2(n: number) { return isFinite(n) ? n.toFixed(2).replace('.', ',') : ''; }

type ProductKey = "nom" | "sh" | "sv" | "otros";

type Product = {
  bonifPct: number;
  annualCost: number;
  enabled: boolean;
};

const LANG_STORAGE_KEY = "finanzas.lang";
const THEME_STORAGE_KEY = "finanzas.theme";
type ThemeMode = "light" | "dark";

const getStoredLang = (): Lang => {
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

type MortgageLine = {
  id: string;
  bank: string;
  tinPct: number;
  upfrontCost: number;
  products: Record<ProductKey, Product>;
};

const newLine = (i: number): MortgageLine => ({
  id: Math.random().toString(36).slice(2),
  bank: `Banco ${i}`,
  tinPct: 2.0,
  upfrontCost: 0,
  products: {
    nom:   { bonifPct: 0.0, annualCost: 0, enabled: true },
    sh:    { bonifPct: 0.0, annualCost: 0, enabled: true },
    sv:    { bonifPct: 0.0, annualCost: 0, enabled: true },
    otros: { bonifPct: 0.0, annualCost: 0, enabled: true },
  }
});

const defaultProducts = (): Record<ProductKey, Product> => ({
  nom:   { bonifPct: 0.0, annualCost: 0, enabled: true },
  sh:    { bonifPct: 0.0, annualCost: 0, enabled: true },
  sv:    { bonifPct: 0.0, annualCost: 0, enabled: true },
  otros: { bonifPct: 0.0, annualCost: 0, enabled: true },
});

type MortgageShareState = {
  amount: number;
  years: number;
  lines: Array<{
    bank: string;
    tinPct: number;
    upfrontCost: number;
    products: Record<ProductKey, Product>;
  }>;
};

const clampNum = (value: number, min: number, max: number) => clamp(Number.isFinite(value) ? value : min, min, max);

const MIN_YEARS = 1;
const MAX_YEARS = 40;
const clampYears = (years: number) => clampNum(years, MIN_YEARS, MAX_YEARS);

const normalizeProducts = (products?: Partial<Record<ProductKey, Partial<Product>>>): Record<ProductKey, Product> => {
  const base = defaultProducts();
  if (!products) return base;
  (Object.keys(base) as ProductKey[]).forEach((key) => {
    const incoming = products[key];
    if (incoming) {
      base[key] = {
        bonifPct: clampNum(Number(incoming.bonifPct ?? base[key].bonifPct), 0, 5),
        annualCost: clampNum(Number(incoming.annualCost ?? base[key].annualCost), 0, 1_000_000),
        enabled: typeof incoming.enabled === "boolean" ? incoming.enabled : base[key].enabled,
      };
    }
  });
  return base;
};

const parseShareState = (raw: string): MortgageShareState | null => {
  try {
    const decoded = JSON.parse(atob(raw));
    if (!decoded || typeof decoded !== "object") return null;
    const amount = clampNum(Number(decoded.amount), 0, 50_000_000);
    const years = clampYears(Number(decoded.years));
    const linesRaw = Array.isArray(decoded.lines) ? decoded.lines : [];
    const lines = linesRaw.slice(0, 10).map((line: any, index: number) => ({
      bank: typeof line?.bank === "string" ? line.bank.slice(0, 20) : `Banco ${index + 1}`,
      tinPct: clampNum(Number(line?.tinPct), 0, 30),
      upfrontCost: clampNum(Number(line?.upfrontCost), 0, 1_000_000),
      products: normalizeProducts(line?.products),
    }));
    return { amount, years, lines };
  } catch (error) {
    return null;
  }
};

const buildShareState = (amount: number, years: number, lines: MortgageLine[]): MortgageShareState => ({
  amount: clampNum(amount, 0, 50_000_000),
  years: clampYears(years),
  lines: lines.map((line) => ({
    bank: line.bank.slice(0, 20),
    tinPct: clampNum(line.tinPct, 0, 30),
    upfrontCost: clampNum(line.upfrontCost, 0, 1_000_000),
    products: normalizeProducts(line.products),
  })),
});

const buildShareUrl = (state: MortgageShareState) => {
  if (typeof window === "undefined") return "";
  const payload = btoa(JSON.stringify(state));
  const url = new URL(window.location.href);
  url.searchParams.set("share", payload);
  return url.toString();
};

const PRODUCT_LABEL: Record<ProductKey, string> = { nom: "Nom", sh: "SH", sv: "SV", otros: "Otros" };

const TEXTS = {
  es: {
    back: "Volver a Inicio",
    title: "Comparador de hipotecas",
    subtitle: "Compara cuotas, TAE y coste total con y sin bonificaciones.",
    amount: "Importe a financiar",
    amountInfo: "En el Importe a financiar no incluyas la entrada ni otros impuestos.",
    term: "Plazo",
    lines: "Ofertas a comparar",
    addLine: "Añadir hipoteca",
    shareLink: "Compartir",
    shareCopied: "Enlace copiado",
    shareReady: "Listo para compartir",
    max10: "Máx. 10",
    bank: "Banco",
    tinBase: "TIN",
    tinInfo: "Interés sin Bonificar.",
    bonif: "Bonificación",
    annualCost: "Coste anual",
    upfrontCost: "Gastos iniciales del préstamo (€)",
    noDiscounts: "Sin bonificaciones",
    withDiscounts: "Con productos bonificadores",
    selector: "Productos a tener en cuenta",
    results: "Comparativa",
    monthlyNo: "Cuota mensual",
    taeNo: "TAE",
    costAnnualProducts: "Coste Anual",
    costAnnualInfo: "Importe anualizado de cuotas y productos. Los gastos iniciales se incluyen una sola vez en el total.",
    costTotalHip: "Coste Total Hipoteca",
    costTotalInfoNoProd: "Incluye las cuotas y los gastos iniciales del préstamo.",
    costTotalInfoWithProd: "Incluye cuotas, gastos iniciales y productos seleccionados durante el plazo simulado.",
    productsCol: "Productos",
    productsInfo: "Para cada banco, selecciona los productos que quieras incluir para calcular el coste con bonificaciones.",
    monthlyYes: "Cuota mensual",
    taeYes: "TAE",
    products: "Productos",
    totalWithProductsLabel: "Con productos",
    totalWithoutProductsLabel: "Sin productos",
    interests: "Intereses",
    payroll: "Nómina",
    payrollInfo: "Nómina y otros productos vinculados que no tengan coste pero sí obliguen su uso, como tarjetas de crédito.",
    homeIns: "Seguro de Hogar",
    lifeIns: "Seguro de Vida",
    others: "Otros",
    notesTitle: "Notas",
    notes1: "El TIN es el tipo nominal anual; la TAE refleja la capitalización (p. ej., mensual): sin gastos y con cuotas mensuales, TAE = (1 + TIN/12)^12 − 1.",
    notes2: "La TAE estimada descuenta del importe recibido los gastos iniciales del préstamo y prorratea el coste anual de los productos. Si el préstamo no tiene importe, plazo o desembolso neto positivo, no se muestra TAE.",
    notes3: "En la columna Productos puedes activar o desactivar Nómina, Seguro de Hogar, Seguro de Vida y Otros para incluirlos en el cálculo bonificado.",
    notes4: "Cuota por amortización francesa, con TIN y costes constantes. Las bonificaciones restan puntos porcentuales al TIN base. Para comparar con la TAE de la FEIN, introduce los gastos obligatorios y comprueba cuándo se cobran.",
    langES: "ES",
    langEN: "EN",
    useComma: "Usa coma para decimales",
    minus05: "−0,05",
    plus05: "+0,05",
    delete: "Eliminar línea",
  },
  en: {
    back: "Back to Home",
    title: "Mortgage Offer Comparator",
    subtitle: "Compare payments, APR and total cost with and without discounts.",
    amount: "Amount to finance",
    amountInfo: "Do not include the down payment or taxes in the financed amount.",
    term: "Term",
    lines: "Offers to compare",
    addLine: "Add mortgage",
    shareLink: "Share",
    shareCopied: "Link copied",
    shareReady: "Ready to share",
    max10: "Max 10",
    bank: "Bank",
    tinBase: "TIN",
    tinInfo: "Base interest (no discounts).",
    bonif: "Discount",
    annualCost: "Annual cost",
    upfrontCost: "Upfront loan costs (€)",
    noDiscounts: "Without discounts",
    withDiscounts: "With discount-linked products",
    selector: "Products to include",
    results: "Comparison",
    monthlyNo: "Monthly payment",
    taeNo: "APR / TAE",
    costAnnualProducts: "Annual Cost",
    costAnnualInfo: "Annualized payments and product costs. Upfront costs are included once in the total.",
    costTotalHip: "Mortgage Total Cost",
    costTotalInfoNoProd: "Includes repayments and upfront loan costs.",
    costTotalInfoWithProd: "Includes repayments, upfront loan costs and selected products over the simulated term.",
    productsCol: "Products",
    productsInfo: "For each bank, select the products you want to include to compute the discounted cost.",
    monthlyYes: "Monthly payment",
    taeYes: "APR",
    products: "Products",
    totalWithProductsLabel: "With products",
    totalWithoutProductsLabel: "Without products",
    interests: "Interest",
    payroll: "Payroll",
    payrollInfo: "Payroll and other linked products without direct cost but required usage, like credit cards.",
    homeIns: "Home insurance",
    lifeIns: "Life insurance",
    others: "Other",
    notesTitle: "Notes",
    notes1: "TIN is the nominal annual rate; APR reflects compounding (e.g., monthly): with monthly payments and no fees, APR = (1 + TIN/12)^12 − 1.",
    notes2: "Estimated APR deducts upfront loan costs from the initial advance and spreads annual product costs across monthly payments. APR requires a positive loan amount, term and net advance.",
    notes3: "In the Products column you can toggle Payroll, Home, Life and Other to include them in the discounted calculation.",
    notes4: "The monthly payment uses the French amortization method with constant rates and costs. Discounts subtract percentage points from the base TIN. For comparison with the lender’s ESIS, enter mandatory costs and check when they are charged.",
    langES: "ES",
    langEN: "EN",
    useComma: "Use comma for decimals",
    minus05: "−0.05",
    plus05: "+0.05",
    delete: "Delete row",
  }
} as const;

type Lang = keyof typeof TEXTS;

type I18n = { [K in keyof typeof TEXTS['es']]: string };

function InfoTip({ content, label = 'Información', side = 'bottom', className = '' }: { content: React.ReactNode; label?: string; side?: 'top' | 'bottom'; className?: string; }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: Event) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || popRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onScroll = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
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
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(v => !v)}
        className={`inline-flex items-center justify-center w-4 h-4 text-[10px] rounded-full border align-middle focus:outline-none focus:ring-2 focus:ring-cyan-500 ${open ? 'border-cyan-400 text-cyan-700 bg-cyan-50' : 'border-gray-300 text-gray-600 bg-white'}`}
      >
        i
      </button>
      {open && (
        <div
          ref={popRef}
          id={id}
          role="tooltip"
          className={`absolute z-50 ${side === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'} left-1/2 -translate-x-1/2 max-w-[260px] text-xs p-2 rounded-lg border bg-white shadow-lg text-gray-700`}
        >
          {content}
        </div>
      )}
    </span>
  );
}

function PercentInput({ label, value, min, max, onChange, t }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; t: I18n; }) {
  const [text, setText] = useState<string>(toComma2(value));
  const [dotError, setDotError] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused && text === "") setText(toComma2(value));
  }, [value]);

  const apply = (raw: string) => {
    setText(raw);
    if (raw === "") { setDotError(false); return; }
    const hasDot = raw.includes(".");
    setDotError(hasDot);
    if (hasDot) return;
    const cleaned = raw.replace(/[^0-9,]/g, "").replace(",", ".");
    const num = Number(cleaned);
    if (!isNaN(num)) {
      const bounded = clamp(num, min, max);
      onChange(bounded);
    }
  };

  const bump = (delta: number) => {
    const next = clamp(roundStep05((isFinite(value) ? value : 0) + delta), min, max);
    onChange(next);
    setText(toComma2(next));
    setDotError(false);
  };

  const onBlur: React.FocusEventHandler<HTMLInputElement> = () => {
    setFocused(false);
    if (text === "") return;
    if (text.includes(".")) return;
    const cleaned = text.replace(/[^0-9,]/g, "").replace(",", ".");
    const num = Number(cleaned);
    if (!isNaN(num)) onChange(clamp(num, min, max));
  };

  const onKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); bump(+0.05); }
    if (e.key === 'ArrowDown') { e.preventDefault(); bump(-0.05); }
  };

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="decimal" aria-label={label}
        className={`w-full border rounded-xl p-2 pr-10 focus:outline-none focus:ring-2 ${dotError ? 'border-red-500 ring-red-400 focus:ring-red-400' : 'focus:ring-cyan-500 focus:border-cyan-500'}`}
        value={text}
        onChange={(e) => apply(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder="0,00"
        aria-invalid={dotError}
        title={dotError ? t.useComma : ''}
      />
      {!focused && (
        <span className="absolute inset-y-0 right-2 flex items-center text-gray-500 pointer-events-none">%</span>
      )}
      {focused && (
        <div className="absolute inset-y-0 right-1 flex flex-col divide-y border-l rounded-r-md bg-white shadow-sm overflow-hidden select-none">
          <button
            type="button"
            aria-label={t.plus05}
            onMouseDown={(e)=>e.preventDefault()}
            onClick={()=>bump(+0.05)}
            className="w-6 flex-1 text-[10px] leading-none hover:bg-gray-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="mx-auto mt-1 h-3 w-3"><path fillRule="evenodd" d="M14.78 12.28a.75.75 0 01-1.06 0L10 8.56l-3.72 3.72a.75.75 0 01-1.06-1.06l4.25-4.25a.75.75 0 011.06 0l4.25 4.25c.3.3.3.77 0 1.06z" clipRule="evenodd"/></svg>
          </button>
          <button
            type="button"
            aria-label={t.minus05}
            onMouseDown={(e)=>e.preventDefault()}
            onClick={()=>bump(-0.05)}
            className="w-6 flex-1 text-[10px] leading-none hover:bg-gray-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="mx-auto mb-1 h-3 w-3"><path fillRule="evenodd" d="M5.22 7.72a.75.75 0 011.06 0L10 11.44l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 8.78a.75.75 0 010-1.06z" clipRule="evenodd"/></svg>
          </button>
        </div>
      )}
    </div>
  );
}

function MoneyInput({ label, value, onChange, t }: { label: string; value: number; onChange: (v: number) => void; t: I18n; }) {
  const [text, setText] = useState<string>(toComma2(value));
  const [dotError, setDotError] = useState(false);
  const [focused, setFocused] = useState(false);
  const [wantsDecimals, setWantsDecimals] = useState<boolean>(true);

  useEffect(() => {
    if (!focused && text !== "") {
      setText(wantsDecimals ? toComma2(value) : String(Math.trunc(value)));
    }
  }, [value]);

  const apply = (raw: string) => {
    setText(raw);
    if (raw === "") { setDotError(false); return; }
    const hasDot = raw.includes(".");
    setDotError(hasDot);
    if (hasDot) return;
    setWantsDecimals(raw.includes(","));
    const cleaned = raw.replace(/[^0-9,]/g, "").replace(",", ".");
    const num = Number(cleaned);
    if (!isNaN(num)) onChange(num);
  };

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="decimal" aria-label={label}
        className={`w-full border rounded-xl p-2 pr-8 focus:outline-none focus:ring-2 ${dotError ? 'border-red-500 ring-red-400 focus:ring-red-400' : 'focus:ring-cyan-500 focus:border-cyan-500'}`}
        value={text}
        onChange={(e) => apply(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); if (text !== "") setText(wantsDecimals ? toComma2(value) : String(Math.trunc(value))); }}
        placeholder="0,00"
        aria-invalid={dotError}
        title={dotError ? t.useComma : ''}
      />
      <span className="absolute inset-y-0 right-2 flex items-center text-gray-500 pointer-events-none">€</span>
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

export default function App() {
  const [lang, setLang] = useState<Lang>(getStoredLang);
  const [themeChoice, setThemeChoice] = useState<ThemeMode | null>(getStoredThemeChoice);
  const t: I18n = TEXTS[lang];
  const locale = lang === "es" ? "es-ES" : "en-GB";
  const activeTheme = resolveTheme(themeChoice);
  const label = (spanish: string, english: string) => lang === "es" ? spanish : english;
  const products: Record<ProductKey, string> = { nom: t.payroll, sh: t.homeIns, sv: t.lifeIns, otros: t.others };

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

  const [amount, setAmount] = useState<number>(250000);
  const [years, setYears] = useState<number>(30);
  const nMonths = useMemo(() => Math.round(years * 12), [years]);

  const [lines, setLines] = useState<MortgageLine[]>([newLine(1), newLine(2)]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const allOpen = lines.length > 0 && lines.every(line => expanded.includes(line.id));
  const toggleAll = () => setExpanded(allOpen ? [] : lines.map(line => line.id));
  const [shareUrl, setShareUrl] = useState<string>("");
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const shareParam = params.get("share");
    if (!shareParam) return;
    const parsed = parseShareState(shareParam);
    if (!parsed) return;
    setAmount(parsed.amount);
    setYears(parsed.years);
    setLines(parsed.lines.map((line, index) => ({
      id: Math.random().toString(36).slice(2),
      bank: line.bank,
      tinPct: line.tinPct,
      upfrontCost: line.upfrontCost,
      products: normalizeProducts(line.products),
    })));
  }, []);

  const canAdd = lines.length < 10;

  const addLine = () => { if (!canAdd) return; setLines(prev => [...prev, newLine(prev.length + 1)]); };
  const deleteLine = (id: string) => {
    setLines(prev => prev.filter(l => l.id !== id));
    setExpanded(prev => prev.filter(key => key !== id));
  };

  const updateLine = (id: string, patch: Partial<MortgageLine>) => {
    setLines(prev => prev.map(l => (l.id === id ? { ...l, ...patch, products: patch.products ? { ...l.products, ...patch.products } : l.products } : l)));
  };
  const updateProduct = (id: string, key: ProductKey, patch: Partial<Product>) => {
    setLines(prev => prev.map(l => l.id === id ? { ...l, products: { ...l.products, [key]: { ...l.products[key], ...patch } } } : l));
  };

  const onShare = async () => {
    const nextUrl = buildShareUrl(buildShareState(amount, years, lines));
    if (!nextUrl) return;
    setShareUrl(nextUrl);
    setShareCopied(false);
    try {
      await navigator.clipboard.writeText(nextUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch (error) {
      setShareCopied(false);
    }
  };

  const computed = useMemo(() => lines.map(line => ({
    ...line,
    ...calculateMortgageOffer(amount, nMonths, line.tinPct, line.upfrontCost, Object.values(line.products)),
  })), [lines, amount, nMonths]);


  const ranked = computed.map((offer, index) => ({
    ...offer,
    index,
    lowest: Math.min(offer.totalNo, offer.totalYesWithProd),
  })).sort((a, b) => a.lowest - b.lowest);
  const [best, second] = ranked;
  const tied = second && Math.round(second.lowest * 100) === Math.round(best.lowest * 100);

  return (
    <>
      <div className="screen">
        <div className="topbar bg-white/80 backdrop-blur border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
            <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-600 hover:text-cyan-700 hover:underline">
              <span aria-hidden="true">←</span>{TEXTS[lang].back}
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
                  {TEXTS[lang].langES}
                </button>
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  aria-pressed={lang === "en"}
                  className={`inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    lang === "en" ? "bg-cyan-600 text-white" : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {TEXTS[lang].langEN}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="page">
          <div className="heading">
            <h1>{t.title}</h1>
            <button
              type="button"
              className="expand"
              onClick={toggleAll}
              aria-expanded={allOpen}
              disabled={!lines.length}
            >
              {allOpen ? label("Contraer detalles", "Collapse details") : label("Mostrar todo", "Expand all")}
            </button>
          </div>
          <p className="text-sm md:text-base text-gray-700 mb-6 mt-2">{t.subtitle}</p>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                <div>
                  <label className="block text-base md:text-lg font-semibold flex items-center gap-1.5">
                    {t.amount}
                    <InfoTip className="ml-1" content={t.amountInfo} label="Información: Importe a financiar" />
                  </label>
                  <div className="relative mt-1">
                    <input
                      type="number"
                      className="w-full border rounded-xl p-2 pr-10 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                      aria-label={t.amount}
                      value={amount}
                      onChange={(e) => setAmount(clamp(Number(e.target.value) || 0, 0, 50_000_000))}
                      min={0}
                      step={1000}
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center text-gray-500 pointer-events-none">
                      €
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-base md:text-lg font-semibold">{t.term}</label>
                  <div className="space-y-1.5 mt-1">
                    <input
                      type="range"
                      className="w-full accent-cyan-600"
                      min={MIN_YEARS}
                      max={MAX_YEARS}
                      step={1}
                      aria-label={t.term}
                      value={years}
                      onChange={(e) => setYears(clampYears(Number(e.target.value)))}
                    />
                    <div className="text-center text-sm font-medium">
                      {years} {lang === "es" ? (years === 1 ? "año" : "años") : years === 1 ? "yr" : "yrs"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {best && (
              <div className="result best" aria-live="polite">
                {label("Menor coste total", "Lowest total cost")} ·{" "}
                {tied ? label("Empate", "Tie") : best.bank || label("Oferta ", "Offer ") + (best.index + 1)}
                <strong>{formatEUR(best.lowest, locale)}</strong>
                {!tied && (best.totalNo <= best.totalYesWithProd ? t.noDiscounts : t.withDiscounts)}
                {second && !tied && (
                  <>
                    {" · "}{formatEUR(second.lowest - best.lowest, locale)}{" "}
                    {label("menos que la siguiente oferta", "less than the next offer")}
                  </>
                )}
              </div>
            )}
            <div>
              <div className="flex flex-wrap gap-y-2 items-center justify-between mb-3">
                <h2 className="font-semibold">{t.lines}</h2>
                <div className="flex flex-wrap gap-y-2 items-center gap-2">
                  <button
                    onClick={onShare}
                    className="px-3 py-1.5 text-sm rounded-lg border border-cyan-600 text-cyan-700 hover:bg-cyan-50"
                  >
                    {t.shareLink}
                  </button>
                  <button
                    onClick={addLine}
                    disabled={!canAdd}
                    className="px-3 py-1.5 text-sm rounded-lg bg-cyan-600 text-white disabled:opacity-50"
                  >
                    + {t.addLine}
                  </button>
                  <span className="text-xs text-gray-500">{t.max10}</span>
                </div>
              </div>
              {shareUrl && (
                <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    {t.shareReady}
                  </p>
                  <div className="mt-3 flex flex-1 flex-wrap items-center gap-3">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-slate-700 shadow-sm"
                    />
                    {shareCopied && (
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                        {t.shareCopied}
                      </span>
                    )}
                  </div>
                </div>
              )}
              <div className="offers">
                {computed.map((l, i) => (
                  <div className="bg-white rounded-2xl shadow p-4 space-y-3" key={l.id}>
                    <div className="flex justify-between">
                      <h2>
                        {label("Oferta", "Offer")} {i + 1}
                      </h2>
                      <button
                        type="button"
                        aria-label={t.delete}
                        onClick={() => deleteLine(l.id)}
                        className="p-1 text-red-600 hover:text-red-700"
                        title={t.delete}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-4 h-4"
                        >
                          <path d="M3.75 6.75h16.5" />
                          <path d="M9.75 3.75h4.5a1 1 0 0 1 1 1v2H8.75v-2a1 1 0 0 1 1-1z" />
                          <path d="M6.75 6.75l.9 11.1A2.25 2.25 0 0 0 9.9 20.25h4.2a2.25 2.25 0 0 0 2.25-2.4l.9-11.1" />
                          <path d="M10 10.5v7" />
                          <path d="M14 10.5v7" />
                        </svg>
                      </button>
                    </div>
                    <label className="block text-sm">
                      {t.bank}{" "}
                      <input
                        className="w-full border rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                        value={l.bank}
                        onChange={(e) => updateLine(l.id, { bank: e.target.value.slice(0, 20) })}
                        maxLength={20}
                      />
                    </label>
                    <div className="paired items-end">
                      <div>
                        <div className="text-sm mb-1">
                          {t.tinBase}
                          <InfoTip content={t.tinInfo} label="TIN" />
                        </div>
                        <div className="col-span-1">
                          <PercentInput
                            label={t.tinBase}
                            value={l.tinPct}
                            min={0}
                            max={30}
                            onChange={(v) => updateLine(l.id, { tinPct: v })}
                            t={t}
                          />
                        </div>
                      </div>
                      <label className="block text-sm">
                        {t.upfrontCost}
                        <input
                          type="number"
                          min={0}
                          max={1_000_000}
                          step={0.01}
                          className="mt-1 w-full rounded-xl border p-2 text-base"
                          value={l.upfrontCost}
                          onChange={(event) =>
                            updateLine(l.id, { upfrontCost: clampNum(Number(event.target.value), 0, 1_000_000) })
                          }
                        />
                      </label>
                    </div>
                    <details
                      open={expanded.includes(l.id)}
                      onToggle={(event) => {
                        const open = event.currentTarget.open;
                        setExpanded((ids) =>
                          ids.includes(l.id) === open
                            ? ids
                            : open
                              ? [...ids, l.id]
                              : ids.filter((id) => id !== l.id),
                        );
                      }}
                    >
                      <summary className="cursor-pointer">
                        {t.products} · {Object.values(l.products).filter((x) => x.enabled).length} / 4
                      </summary>
                      <div className="space-y-3 pt-3">
                        {(["nom", "sh", "sv", "otros"] as ProductKey[]).map((k) => (
                          <div key={k}>
                            <div className="flex gap-2">
                              <label>
                                <input
                                  type="checkbox"
                                  checked={l.products[k].enabled}
                                  onChange={(e) => updateProduct(l.id, k, { enabled: e.target.checked })}
                                />{" "}
                                {products[k]}
                              </label>
                              {k === "nom" && <InfoTip content={t.payrollInfo} label={t.payroll} />}
                            </div>
                            <div className="paired text-sm mt-1">
                              <div>
                                {t.bonif}
                                <PercentInput
                                  label={products[k] + " · " + t.bonif}
                                  value={l.products[k].bonifPct}
                                  min={0}
                                  max={5}
                                  onChange={(v) => updateProduct(l.id, k, { bonifPct: v })}
                                  t={t}
                                />
                              </div>
                              {k !== "nom" && (
                                <div>
                                  {t.annualCost}
                                  <MoneyInput
                                    label={products[k] + " · " + t.annualCost}
                                    value={l.products[k].annualCost}
                                    onChange={(v) => updateProduct(l.id, k, { annualCost: v })}
                                    t={t}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                    <div className="highlight paired">
                      {[false, true].map((withProducts) => (
                        <div key={String(withProducts)}>
                          {withProducts ? t.withDiscounts : t.noDiscounts}
                          <b>
                            {formatEUR(withProducts ? l.monthlyYes : l.monthlyNo, locale)} / {label("mes", "mo")}
                          </b>
                          {t.taeNo} {formatPct(withProducts ? l.taeYes : l.taeNo, locale)}
                          <div className="mt-2">Total</div>
                          <b>{formatEUR(withProducts ? l.totalYesWithProd : l.totalNo, locale)}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl shadow p-4">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="comparison-head text-gray-600">
                      <th className="comparison-head-cell py-1 px-2 text-center bg-gray-50/80 rounded-tl-md border-2 border-gray-200 border-r-4" colSpan={1}>{t.results}</th>
                      <th className="comparison-head-cell py-1 px-2 text-center bg-gray-50/80 border-2 border-gray-200" colSpan={3}>{t.noDiscounts}</th>
                      <th className="comparison-head-cell py-1 px-2 text-center bg-gray-50/80 rounded-tr-md border-2 border-gray-200" colSpan={5}>{t.withDiscounts}</th>
                    </tr>
                    <tr className="text-gray-600">
                      <th className="py-2 pr-3 text-left border-r-2 border-gray-200">{t.bank}</th>
                      <th className="py-2 pr-3 text-center border-l-2 border-gray-200">{t.monthlyNo}</th>
                      <th className="py-2 pr-3 text-center">{t.taeNo}</th>
                      <th className="py-2 pr-3 text-center border-r-2 border-gray-200">{t.costTotalHip}
                        <InfoTip className="ml-1" content={t.costTotalInfoNoProd} label="Información: Coste Total Hipoteca" />
                      </th>

                      <th className="py-2 pr-3 text-center border-l-2 border-gray-200">{t.productsCol}
                        <InfoTip className="ml-1" content={t.productsInfo} label="Información: Productos" />
                      </th>
                      <th className="py-2 pr-3 text-center">{t.monthlyYes}</th>
                      <th className="py-2 px-2 text-center w-24">{t.costAnnualProducts}
                        <InfoTip className="ml-1" content={t.costAnnualInfo} label="Información: Coste anual con productos" />
                      </th>
                      <th className="py-2 pr-3 text-center">{t.taeYes}</th>
                      <th className="py-2 pr-3 text-center">{t.costTotalHip}
                        <InfoTip className="ml-1" content={t.costTotalInfoWithProd} label="Información: Coste Total Hipoteca con productos" />
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {computed.map((c) => {
                      const line = lines.find(x => x.id === c.id)!;
                      return (
                        <tr key={c.id} className="border-t align-top">
                          <td className="py-2 pr-3 font-medium border-r-2 border-gray-200">
                            {c.bank || "—"}
                            <div className="text-xs text-gray-500">TIN: {c.tinBasePct.toFixed(2)}% → {c.tinBonifPct.toFixed(2)}%</div>
                          </td>
                          <td className="py-2 pr-3 text-center border-l-2 border-gray-200">{formatEUR(c.monthlyNo, locale)}</td>
                          <td className="py-2 pr-3 text-center">{formatPct(c.taeNo, locale)}</td>
                          <td className="py-2 pr-3 text-center border-r-2 border-gray-200">{formatEUR(c.totalNo, locale)}
                            <div className="text-xs text-gray-500">{t.interests}: {formatEUR(c.interestNo, locale)}</div>
                          </td>
                          <td className="py-2 pr-3 text-center border-l-2 border-gray-200">
                            <div className="inline-flex gap-0 justify-center" role="group" aria-label={t.selector}>
                              {(["nom","sh","sv","otros"] as ProductKey[]).map((k) => (
                                <label key={k} className="relative cursor-pointer">
                                  <input type="checkbox" className="sr-only peer" checked={line.products[k].enabled}
                                    onChange={(e)=>updateProduct(line.id,k,{ enabled: e.target.checked })} />
                                  <span className="px-1.5 py-0.5 text-[10px] border border-gray-300 block select-none text-gray-700 hover:bg-gray-50 peer-checked:bg-cyan-600 peer-checked:text-white peer-checked:border-cyan-600 -ml-px first:ml-0 rounded-none first:rounded-l-full last:rounded-r-full">
                                    {PRODUCT_LABEL[k]}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </td>
                          <td className="py-2 pr-3 text-center">{formatEUR(c.monthlyYes, locale)}</td>
                          <td className="py-2 px-2 text-center w-24">{formatEUR(c.annualTotal, locale)}
                            {c.annualProducts > 0 && (
                              <div className="text-xs text-gray-500">{t.products}: {formatEUR(c.annualProducts, locale)}</div>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-center">{formatPct(c.taeYes, locale)}</td>
                          <td className="py-2 pr-3 text-center">
                            <div>{t.totalWithProductsLabel}: {formatEUR(c.totalYesWithProd, locale)}</div>
                            <div>{t.totalWithoutProductsLabel}: {formatEUR(c.totalYesNoProd, locale)}</div>
                            <div className="text-xs text-gray-500">{t.interests}: {formatEUR(c.interestYes, locale)}</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="text-xs text-gray-600 leading-relaxed mt-4">
                <p className="mb-1 font-medium">{t.notesTitle}</p>
                <ul className="list-disc ml-5 space-y-1">
                  <li>{t.notes1}</li>
                  <li>{t.notes2}</li>
                  <li>{t.notes3}</li>
                  <li>{t.notes4}</li>
                  <li><a className="underline" href="https://www.boe.es/buscar/act.php?id=BOE-A-2019-3814">{lang === 'es' ? 'Ley 5/2019, fórmula de la TAE' : 'APR formula in Spanish Law 5/2019'}</a></li>
                </ul>
              </div>
            </div>

            <div className="text-base md:text-lg text-gray-500 mt-6">
              © David Gonzalez, si quieres saber más sobre mí, visita <a href="https://dragner.net" className="text-cyan-600 hover:underline" target="_blank" rel="noreferrer">dragner.net</a>
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
