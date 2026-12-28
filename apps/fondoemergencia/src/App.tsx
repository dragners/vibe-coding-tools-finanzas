import { computeRecommendedMonths, emergencyFundTarget } from "./calculations";
import type { EmploymentStatus, HouseholdType } from "./calculations";
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

type ThemeMode = 'light' | 'dark';
type Lang = 'es' | 'en';
const THEME_STORAGE_KEY = 'finanzas.theme';
const LANG_STORAGE_KEY = 'finanzas.lang';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const getStoredThemeChoice = (): ThemeMode | null => {
  if (typeof window === 'undefined') return null;
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
};

const getStoredLang = (): Lang => {
  if (typeof window === 'undefined') return 'es';
  const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
  return stored === 'en' ? 'en' : 'es';
};

const resolveTheme = (themeChoice: ThemeMode | null): ThemeMode => {
  if (themeChoice) return themeChoice;
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const texts = {
  es: {
    back: 'Volver a Inicio',
    title: 'Fondo de emergencia',
    shareLink: 'Compartir',
    shareCopied: 'Enlace copiado',
    shareReady: 'Listo para compartir',
    subtitle:
      'Calcula cuántos meses de gastos esenciales cubriría tu fondo de emergencia. La referencia general es de 3 a 6 meses y el objetivo puede subir si tus ingresos son inestables o tienes personas a cargo.',
    householdTitle: 'Perfil del hogar',
    forWhom: '¿Para quién es?',
    onlyMe: 'Un adulto',
    withFamily: 'Yo y mi familia',
    incomeCount: 'Número de ingresos',
    incomeCountInfo:
      'Número de personas que aportan ingresos laborales al mes. En "Yo y mi familia" se asumen 2 adultos y puedes indicar si entra 1 o 2 nóminas.',
    dependents: 'Personas a cargo',
    employmentStatus: 'Situación laboral por persona',
    workerPrefix: 'Persona',
    publicWorker: 'Funcionario/a',
    salariedWithBenefit: 'Cuenta ajena con paro',
    salariedNoBenefit: 'Cuenta ajena sin paro',
    selfEmployed: 'Autónomo/a o sin prestación',
    unemploymentMonths: 'Meses de paro estimados',
    expensesTitle: 'Gastos mensuales esenciales',
    housing: 'Vivienda (hipoteca o alquiler)',
    food: 'Comida y supermercado',
    loans: 'Préstamos y deudas',
    utilities: 'Suministros (luz, agua, internet)',
    transport: 'Transporte',
    healthEducation: 'Salud, educación y seguros',
    otherNecessary: 'Otros gastos necesarios',
    targetTitle: 'Objetivo del fondo',
    recommendedMonths: 'Meses recomendados',
    recommendedByProfile:
      'Estimación a partir de la estabilidad laboral, la duración de la prestación, las personas a cargo y el peso de vivienda y deuda.',
    monthsToCover: 'Meses a cubrir',
    useRecommended: 'Usar recomendado',
    emergencyFundTitle: 'Fondo de Emergencia',
    recommendationsTitle: 'Recomendaciones',
    benchmark: 'usa como referencia de 3 a 6 meses de gastos esenciales.',
    recommendationsList: [
      'La duración estimada del paro ajusta el objetivo, que sigue cubriendo el gasto esencial completo.',
      'Mantén una parte del fondo disponible de inmediato para usar de un momento a otro.',
      'Mantén el dinero en productos líquidos y de bajo riesgo, como cuentas de ahorro de disponibilidad inmediata.',
    ],
    referralTitle:
      'Si no tienes cuenta de ahorro en MyInvestor, puedes crearla usando el enlace de referido; así nos ayudas a crecer y te llevas 25€:',
    referralLinkLabel: 'Crear cuenta con MyInvestor',
    referralCode: 'El código de referido es: RQU46',
    footer: '© David Gonzalez, si quieres saber más sobre mí, visita',
    months: 'meses',
    themeSwitcher: 'Selector de tema',
    lightTheme: 'Tema claro',
    darkTheme: 'Tema oscuro',
    languageSwitcher: 'Selector de idioma',
  },
  en: {
    back: 'Back to Home',
    title: 'Emergency Fund',
    shareLink: 'Share',
    shareCopied: 'Link copied',
    shareReady: 'Ready to share',
    subtitle:
      'Estimate how much to set aside for essential expenses. The general benchmark is 3 to 6 months, and the target may be higher if your income is unstable or you have dependants.',
    householdTitle: 'Household profile',
    forWhom: 'Who is this for?',
    onlyMe: 'One adult',
    withFamily: 'Me and my family',
    incomeCount: 'Number of income sources',
    incomeCountInfo:
      'Number of people bringing labor income each month. In "Me and my family" we assume 2 adults, and you can set whether 1 or 2 salaries come in.',
    dependents: 'Dependents',
    employmentStatus: 'Employment status per worker',
    workerPrefix: 'Person',
    publicWorker: 'Public employee',
    salariedWithBenefit: 'Salaried with unemployment benefit',
    salariedNoBenefit: 'Salaried without unemployment benefit',
    selfEmployed: 'Self-employed / no benefit',
    unemploymentMonths: 'Estimated unemployment-benefit months',
    expensesTitle: 'Essential monthly expenses',
    housing: 'Housing (mortgage or rent)',
    food: 'Food and groceries',
    loans: 'Loans and debt',
    utilities: 'Utilities (electricity, water, internet)',
    transport: 'Transport',
    healthEducation: 'Health, education and insurance',
    otherNecessary: 'Other necessary expenses',
    targetTitle: 'Fund target',
    recommendedMonths: 'Recommended months',
    recommendedByProfile:
      'Estimate based on job stability, benefit duration, dependants, and the share of expenses spent on housing and debt.',
    monthsToCover: 'Months to cover',
    useRecommended: 'Use recommended',
    emergencyFundTitle: 'Emergency Fund',
    recommendationsTitle: 'Recommendations',
    benchmark: 'uses 3 to 6 months of essential expenses as a general benchmark.',
    recommendationsList: [
      'Estimated benefit duration adjusts the target, which still covers all essential spending.',
      'Keep part of the fund immediately available so you can use it right away.',
      'Keep the fund in liquid, low-risk products such as instant-access savings accounts.',
    ],
    referralTitle:
      "If you don't have a savings account in MyInvestor, you can create one using the referral link; this helps us grow and gives you €25:",
    referralLinkLabel: 'Create a MyInvestor account',
    referralCode: 'Referral code is: RQU46',
    footer: '© David Gonzalez, want to know more about me? Visit',
    months: 'months',
    themeSwitcher: 'Theme switcher',
    lightTheme: 'Light theme',
    darkTheme: 'Dark theme',
    languageSwitcher: 'Language switcher',
  },
} as const;

const EMPLOYMENT_STATUS_VALUES: EmploymentStatus[] = [
  'funcionario',
  'cuenta_ajena_con_paro',
  'cuenta_ajena_sin_paro',
  'autonomo_sin_paro',
];

const isEmploymentStatus = (value: unknown): value is EmploymentStatus =>
  typeof value === 'string' && EMPLOYMENT_STATUS_VALUES.includes(value as EmploymentStatus);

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

function InfoTip({
  content,
  label = 'Info',
  side = 'bottom',
  className = '',
}: {
  content: React.ReactNode;
  label?: string;
  side?: 'top' | 'bottom';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: Event) => {
      const target = event.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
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
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] align-middle focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
          open ? 'border-cyan-400 bg-cyan-50 text-cyan-700' : 'border-gray-300 bg-white text-gray-600'
        }`}
      >
        i
      </button>
      {open && (
        <div
          ref={popRef}
          id={id}
          role="tooltip"
          className={`absolute left-1/2 z-50 w-[360px] max-w-[92vw] -translate-x-1/2 rounded-lg border bg-white p-2.5 text-xs text-gray-700 shadow-lg ${
            side === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          {content}
        </div>
      )}
    </span>
  );
}

function EuroInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
      <div className="relative">
        <input
          type="number"
          min={0}
          step={10}
          aria-label={label}
          value={value}
          onChange={(event) => onChange(clamp(Number(event.target.value) || 0, 0, 999_999))}
          className="w-full rounded-xl border border-gray-300 p-2 pr-10 focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-500">€</span>
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(getStoredLang);
  const [themeChoice, setThemeChoice] = useState<ThemeMode | null>(getStoredThemeChoice);
  const activeTheme = resolveTheme(themeChoice);
  const label = (spanish: string, english: string) => lang === "es" ? spanish : english;
  const [allOpen, setAllOpen] = useState(false);
  const toggleAll = () => setAllOpen(open => !open);
  const t = texts[lang];
  const locale = lang === 'es' ? 'es-ES' : 'en-GB';

  const formatEUR = (value: number): string =>
    value.toLocaleString(locale, {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    });

  const [householdType, setHouseholdType] = useState<HouseholdType>('solo');
  const [dependents, setDependents] = useState(0);
  const [incomeSources, setIncomeSources] = useState(1);
  const [employmentStatuses, setEmploymentStatuses] = useState<EmploymentStatus[]>([
    'cuenta_ajena_con_paro',
  ]);
  const [unemploymentBenefitMonthsByWorker, setUnemploymentBenefitMonthsByWorker] = useState<number[]>([12]);

  const [housingCost, setHousingCost] = useState(900);
  const [foodCost, setFoodCost] = useState(350);
  const [loansCost, setLoansCost] = useState(150);
  const [utilitiesCost, setUtilitiesCost] = useState(150);
  const [transportCost, setTransportCost] = useState(120);
  const [healthEducationCost, setHealthEducationCost] = useState(80);
  const [otherEssentialCost, setOtherEssentialCost] = useState(100);

  const [isMonthsCustomized, setIsMonthsCustomized] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    if (householdType === 'solo') {
      setIncomeSources(1);
      return;
    }
    setIncomeSources((previous) => clamp(previous, 1, 2));
  }, [householdType]);

  useEffect(() => {
    setEmploymentStatuses((previous) => {
      if (previous.length === incomeSources) return previous;
      if (previous.length > incomeSources) return previous.slice(0, incomeSources);
      return [
        ...previous,
        ...Array.from({ length: incomeSources - previous.length }, () => 'cuenta_ajena_con_paro' as EmploymentStatus),
      ];
    });
  }, [incomeSources]);

  useEffect(() => {
    setUnemploymentBenefitMonthsByWorker((previous) => {
      if (previous.length === incomeSources) return previous;
      if (previous.length > incomeSources) return previous.slice(0, incomeSources);
      return [...previous, ...Array.from({ length: incomeSources - previous.length }, () => 12)];
    });
  }, [incomeSources]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    document.documentElement.lang = lang;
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

  const totalEssentialMonthly = useMemo(
    () =>
      housingCost +
      foodCost +
      loansCost +
      utilitiesCost +
      transportCost +
      healthEducationCost +
      otherEssentialCost,
    [
      housingCost,
      foodCost,
      loansCost,
      utilitiesCost,
      transportCost,
      healthEducationCost,
      otherEssentialCost,
    ],
  );

  const recommendedMonths = useMemo(
    () =>
      computeRecommendedMonths({
        employmentStatuses,
        unemploymentBenefitMonthsByWorker,
        householdType,
        dependents,
        incomeSources,
        housingCost,
        loansCost,
        totalEssential: totalEssentialMonthly,
      }),
    [
      employmentStatuses,
      unemploymentBenefitMonthsByWorker,
      householdType,
      dependents,
      incomeSources,
      housingCost,
      loansCost,
      totalEssentialMonthly,
    ],
  );

  const [selectedMonths, setSelectedMonths] = useState(recommendedMonths);

  useEffect(() => {
    if (!isMonthsCustomized) {
      setSelectedMonths(recommendedMonths);
    }
  }, [recommendedMonths, isMonthsCustomized]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const raw = params.get('s');
    if (!raw) return;

    try {
      const data: unknown = JSON.parse(atob(raw));
      if (!data || typeof data !== 'object') return;
      const shareData = data as Record<string, unknown>;

      const sharedHouseholdType =
        shareData.hh === 'solo' || shareData.hh === 'familia' ? shareData.hh : null;
      const resolvedHouseholdType: HouseholdType = sharedHouseholdType ?? 'solo';
      const maxIncomeSources = resolvedHouseholdType === 'solo' ? 1 : 2;

      if (sharedHouseholdType) {
        setHouseholdType(sharedHouseholdType);
      }

      const sharedIncomeSources =
        typeof shareData.inc === 'number' && Number.isFinite(shareData.inc)
          ? clamp(Math.round(shareData.inc), 1, maxIncomeSources)
          : null;

      const sharedEmploymentStatuses = Array.isArray(shareData.es)
        ? shareData.es.filter(isEmploymentStatus).slice(0, maxIncomeSources)
        : [];

      const targetIncomeSources =
        sharedIncomeSources ??
        (sharedEmploymentStatuses.length > 0
          ? clamp(sharedEmploymentStatuses.length, 1, maxIncomeSources)
          : null);

      if (targetIncomeSources !== null) {
        setIncomeSources(targetIncomeSources);
      }

      if (typeof shareData.dep === 'number' && Number.isFinite(shareData.dep)) {
        setDependents(
          clamp(Math.round(shareData.dep), 0, 8),
        );
      }

      const normalizedWorkers =
        targetIncomeSources ?? clamp(sharedEmploymentStatuses.length || 1, 1, maxIncomeSources);

      if (sharedEmploymentStatuses.length > 0) {
        const normalizedStatuses = [
          ...sharedEmploymentStatuses.slice(0, normalizedWorkers),
          ...Array.from(
            { length: Math.max(0, normalizedWorkers - sharedEmploymentStatuses.length) },
            () => 'cuenta_ajena_con_paro' as EmploymentStatus,
          ),
        ];
        setEmploymentStatuses(normalizedStatuses);
      }

      if (Array.isArray(shareData.ubm)) {
        const normalizedUnemploymentMonths = shareData.ubm
          .slice(0, normalizedWorkers)
          .map((value) =>
            typeof value === 'number' && Number.isFinite(value)
              ? clamp(Math.round(value), 0, 24)
              : 12,
          );
        while (normalizedUnemploymentMonths.length < normalizedWorkers) {
          normalizedUnemploymentMonths.push(12);
        }
        setUnemploymentBenefitMonthsByWorker(normalizedUnemploymentMonths);
      }

      if (typeof shareData.h === 'number' && Number.isFinite(shareData.h)) {
        setHousingCost(clamp(Math.round(shareData.h), 0, 999_999));
      }
      if (typeof shareData.f === 'number' && Number.isFinite(shareData.f)) {
        setFoodCost(clamp(Math.round(shareData.f), 0, 999_999));
      }
      if (typeof shareData.l === 'number' && Number.isFinite(shareData.l)) {
        setLoansCost(clamp(Math.round(shareData.l), 0, 999_999));
      }
      if (typeof shareData.u === 'number' && Number.isFinite(shareData.u)) {
        setUtilitiesCost(clamp(Math.round(shareData.u), 0, 999_999));
      }
      if (typeof shareData.t === 'number' && Number.isFinite(shareData.t)) {
        setTransportCost(clamp(Math.round(shareData.t), 0, 999_999));
      }
      if (typeof shareData.he === 'number' && Number.isFinite(shareData.he)) {
        setHealthEducationCost(clamp(Math.round(shareData.he), 0, 999_999));
      }
      if (typeof shareData.o === 'number' && Number.isFinite(shareData.o)) {
        setOtherEssentialCost(clamp(Math.round(shareData.o), 0, 999_999));
      }

      const sharedSelectedMonths =
        typeof shareData.sm === 'number' && Number.isFinite(shareData.sm)
          ? clamp(Math.round(shareData.sm), 0, 24)
          : null;
      if (sharedSelectedMonths !== null) {
        setSelectedMonths(sharedSelectedMonths);
      }

      if (typeof shareData.mc === 'boolean') {
        setIsMonthsCustomized(shareData.mc);
      } else if (sharedSelectedMonths !== null) {
        setIsMonthsCustomized(true);
      }
    } catch {
      // Ignore invalid share links.
    }
  }, []);

  const updateEmploymentStatus = (index: number, status: EmploymentStatus) => {
    setEmploymentStatuses((previous) => {
      const next = [...previous];
      next[index] = status;
      return next;
    });
  };

  const updateUnemploymentMonths = (index: number, value: number) => {
    setUnemploymentBenefitMonthsByWorker((previous) => {
      const next = [...previous];
      next[index] = clamp(value, 0, 24);
      return next;
    });
  };

  const onShare = async () => {
    if (typeof window === 'undefined') return;

    const payload = btoa(
      JSON.stringify({
        hh: householdType,
        dep: dependents,
        inc: incomeSources,
        es: employmentStatuses.slice(0, incomeSources),
        ubm: unemploymentBenefitMonthsByWorker.slice(0, incomeSources),
        h: housingCost,
        f: foodCost,
        l: loansCost,
        u: utilitiesCost,
        t: transportCost,
        he: healthEducationCost,
        o: otherEssentialCost,
        sm: selectedMonths,
        mc: isMonthsCustomized,
      }),
    );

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
    } catch {
      // Clipboard can be unavailable in some browsers.
    }
  };

  const selectedFundTarget = emergencyFundTarget(totalEssentialMonthly, selectedMonths);

  return (
    <>
      <div className="screen">
        <div className="topbar border-b border-gray-200 bg-white/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
            <a
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-600 hover:text-cyan-700 hover:underline"
            >
              <span aria-hidden="true">&larr;</span> {t.back}
            </a>

            <div className="flex items-center gap-2">
              <div
                className="inline-flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm"
                role="group"
                aria-label={t.themeSwitcher}
              >
                <button
                  type="button"
                  onClick={() => setThemeChoice('light')}
                  aria-label={t.lightTheme}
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
                  aria-label={t.darkTheme}
                  aria-pressed={activeTheme === 'dark'}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    activeTheme === 'dark' ? 'bg-cyan-600 text-white' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <MoonIcon />
                </button>
              </div>

              <div
                className="inline-flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm"
                role="group"
                aria-label={t.languageSwitcher}
              >
                {(['es', 'en'] as Lang[]).map((nextLang) => (
                  <button
                    key={nextLang}
                    type="button"
                    onClick={() => setLang(nextLang)}
                    aria-pressed={lang === nextLang}
                    className={`inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                      lang === nextLang ? 'bg-cyan-600 text-white' : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {nextLang.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="page space-y-6">
          <div>
            <div className="heading">
              <h1>{t.title}</h1>
              <button type="button" className="expand" onClick={toggleAll} aria-expanded={allOpen}>
                {allOpen ? label("Contraer detalles", "Collapse details") : label("Mostrar todo", "Expand all")}
              </button>
            </div>
            <p className="mt-2 max-w-4xl text-sm text-gray-700 md:text-base">{t.subtitle}</p>
          </div>

          <div className="calculator">
            <div className="space-y-4">
              <div className="space-y-4 rounded-2xl bg-white p-4 shadow">
                <h2 className="text-lg font-semibold">{t.householdTitle}</h2>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">{t.forWhom}</label>
                  <div className="flex gap-2">
                    <label className="flex-1 cursor-pointer">
                      <input
                        type="radio"
                        className="peer sr-only"
                        name="householdType"
                        checked={householdType === "solo"}
                        onChange={() => setHouseholdType("solo")}
                      />
                      <span className="block select-none rounded-lg border border-gray-300 py-1.5 text-center text-sm peer-checked:border-cyan-600 peer-checked:bg-cyan-600 peer-checked:text-white">
                        {t.onlyMe}
                      </span>
                    </label>
                    <label className="flex-1 cursor-pointer">
                      <input
                        type="radio"
                        className="peer sr-only"
                        name="householdType"
                        checked={householdType === "familia"}
                        onChange={() => setHouseholdType("familia")}
                      />
                      <span className="block select-none rounded-lg border border-gray-300 py-1.5 text-center text-sm peer-checked:border-cyan-600 peer-checked:bg-cyan-600 peer-checked:text-white">
                        {t.withFamily}
                      </span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 items-end">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      {t.incomeCount}
                      <InfoTip content={t.incomeCountInfo} label={t.incomeCount} className="ml-1" />
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={householdType === "solo" ? 1 : 2}
                      disabled={householdType === "solo"}
                      aria-label={t.incomeCount}
                      value={incomeSources}
                      onChange={(event) =>
                        setIncomeSources(
                          clamp(Math.round(Number(event.target.value) || 1), 1, householdType === "solo" ? 1 : 2),
                        )
                      }
                      className="w-full rounded-xl border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">{t.dependents}</label>
                    <input
                      type="number"
                      min={0}
                      max={8}
                      aria-label={t.dependents}
                      value={dependents}
                      onChange={(event) => setDependents(clamp(Math.round(Number(event.target.value) || 0), 0, 8))}
                      className="w-full rounded-xl border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">{t.employmentStatus}</label>
                  <div className="space-y-2">
                    {employmentStatuses.map((status, index) => (
                      <div key={index}>
                        <label className="mb-1 block text-xs font-medium text-gray-500">
                          {t.workerPrefix} {index + 1}
                        </label>
                        <select
                          aria-label={t.employmentStatus}
                          value={status}
                          onChange={(event) =>
                            updateEmploymentStatus(index, event.target.value as EmploymentStatus)
                          }
                          className="w-full rounded-xl border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        >
                          <option value="funcionario">{t.publicWorker}</option>
                          <option value="cuenta_ajena_con_paro">{t.salariedWithBenefit}</option>
                          <option value="cuenta_ajena_sin_paro">{t.salariedNoBenefit}</option>
                          <option value="autonomo_sin_paro">{t.selfEmployed}</option>
                        </select>
                        {status === "cuenta_ajena_con_paro" && (
                          <div className="mt-2">
                            <label className="mb-1 block text-xs font-medium text-gray-500">
                              {t.unemploymentMonths}
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={24}
                                step={1}
                                aria-label={t.unemploymentMonths}
                                value={unemploymentBenefitMonthsByWorker[index] ?? 12}
                                onChange={(event) =>
                                  updateUnemploymentMonths(index, Number(event.target.value) || 0)
                                }
                                className="flex-1 accent-cyan-600"
                              />
                              <span className="w-12 text-right text-sm font-medium">
                                {unemploymentBenefitMonthsByWorker[index] ?? 12}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {employmentStatuses.length === 0 && (
                      <p className="text-xs text-gray-500">{t.incomeCountInfo}</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-3 rounded-2xl bg-white p-4 shadow">
                <h2 className="text-lg font-semibold">{t.expensesTitle}</h2>
                <EuroInput label={t.housing} value={housingCost} onChange={setHousingCost} />
                <EuroInput label={t.food} value={foodCost} onChange={setFoodCost} />
                <details open={allOpen} onToggle={(event) => setAllOpen(event.currentTarget.open)}>
                  <summary className="cursor-pointer">
                    {label("Otros gastos mensuales", "Other monthly costs")} ·{" "}
                    {formatEUR(totalEssentialMonthly - housingCost - foodCost)}
                  </summary>
                  <div className="space-y-3 pt-3">
                    <EuroInput label={t.loans} value={loansCost} onChange={setLoansCost} />
                    <EuroInput label={t.utilities} value={utilitiesCost} onChange={setUtilitiesCost} />
                    <EuroInput label={t.transport} value={transportCost} onChange={setTransportCost} />
                    <EuroInput
                      label={t.healthEducation}
                      value={healthEducationCost}
                      onChange={setHealthEducationCost}
                    />
                    <EuroInput
                      label={t.otherNecessary}
                      value={otherEssentialCost}
                      onChange={setOtherEssentialCost}
                    />
                  </div>
                </details>
                <div className="highlight flex justify-between">
                  <span>Total</span>
                  <b>{formatEUR(totalEssentialMonthly)}</b>
                </div>
              </div>
            </div>
            <aside className="space-y-4">
              <div className="result" aria-live="polite">
                {t.emergencyFundTitle}
                <strong>{formatEUR(selectedFundTarget)}</strong>
                {selectedMonths} {t.months} × {formatEUR(totalEssentialMonthly)}
                <div className="months" aria-hidden="true">
                  {Array.from({ length: 24 }, (_, i) => (
                    <i key={i} className={i < selectedMonths ? "covered" : ""} />
                  ))}
                </div>
              </div>
              <div className="space-y-4 rounded-2xl bg-white p-4 shadow">
                <h2 className="text-lg font-semibold">{t.targetTitle}</h2>

                <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-700">
                    {t.recommendedMonths}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-cyan-700">
                    {recommendedMonths} {t.months}
                  </p>
                  <p className="mt-1 text-xs text-cyan-700">{t.recommendedByProfile}</p>
                </div>

                <div>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
                    <label className="text-sm font-medium text-gray-700">{t.monthsToCover}</label>
                    {isMonthsCustomized && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMonthsCustomized(false);
                          setSelectedMonths(recommendedMonths);
                        }}
                        className="rounded-full border border-cyan-600 px-3 py-1 text-xs font-semibold text-cyan-700 hover:bg-cyan-50"
                      >
                        {t.useRecommended}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={1}
                      aria-label={t.monthsToCover}
                      value={selectedMonths}
                      onChange={(event) => {
                        setSelectedMonths(Number(event.target.value));
                        setIsMonthsCustomized(true);
                      }}
                      className="flex-1 accent-cyan-600"
                    />
                    <span className="w-14 text-right text-sm font-medium">{selectedMonths}</span>
                  </div>
                </div>
                <div className="no-print">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onShare}
                      className="rounded-full border border-cyan-600 bg-cyan-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:border-cyan-700 hover:bg-cyan-700"
                    >
                      {t.shareLink}
                    </button>
                  </div>
                  {shareUrl && (
                    <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                        {t.shareReady}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <input
                          type="text"
                          value={shareUrl}
                          readOnly
                          className="min-w-[220px] flex-1 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs text-gray-700 shadow-sm"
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
              </div>
            </aside>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow">
            <h3 className="text-lg font-semibold text-gray-900">{t.recommendationsTitle}</h3>
            <ul className="mt-3 space-y-2 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <span className="mt-[2px] text-cyan-600">•</span>
                <span>
                  <a
                    className="text-cyan-700 underline"
                    href="https://www.finanzasparatodos.es/propositos-financieros-para-2026-crear-un-fondo-de-emergencia-e-invertir-a-largo-plazo"
                  >
                    Finanzas para Todos
                  </a>{' '}
                  {t.benchmark}
                </span>
              </li>
              {t.recommendationsList.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-[2px] text-cyan-600">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="keep-light-panel mt-6 rounded-2xl border border-cyan-200 bg-cyan-50 p-5 text-sm text-cyan-900">
              <p className="text-[15px] font-semibold text-cyan-900">{t.referralTitle}</p>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  •{' '}
                  <a
                    href="https://newapp.myinvestor.es/do/signup?promotionalCode=RQU46"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-cyan-700 underline"
                  >
                    {t.referralLinkLabel}
                  </a>
                </li>
                <li>• {t.referralCode}</li>
              </ul>
            </div>
          </div>

          <footer className="text-sm text-gray-500">
            <span>{t.footer}</span>{' '}
            <a href="https://dragner.net/" target="_blank" rel="noreferrer" className="text-cyan-600 hover:underline">
              dragner.net
            </a>
          </footer>

        </div>
      </div>
    </>
  );
}
