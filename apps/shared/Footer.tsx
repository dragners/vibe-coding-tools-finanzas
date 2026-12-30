import "./footer.css";

const copy = {
  es: {
    disclaimer: "Contenido informativo. No constituye asesoramiento financiero.",
    privacy: "100% gratuita y privada",
    data: "No guardamos tus datos financieros ni usamos cookies.",
  },
  en: {
    disclaimer: "For information only. This is not financial advice.",
    privacy: "100% free and private",
    data: "We don’t store your financial data or use cookies.",
  },
};

export function Footer({ lang }: { lang: keyof typeof copy }) {
  const text = copy[lang];
  return (
    <footer className="tool-footer">
      <div className="tool-footer__inner">
        <div>
          <strong>© David González</strong> ·{" "}
          <a href="https://dragner.net/" target="_blank" rel="noopener">dragner.net</a>
          <p>{text.disclaimer}</p>
        </div>
        <div className="tool-footer__privacy">
          <strong>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="10" width="14" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
            </svg>
            {text.privacy}
          </strong>
          <p>{text.data}</p>
        </div>
      </div>
    </footer>
  );
}
