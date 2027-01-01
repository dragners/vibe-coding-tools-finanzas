// Vite inserta estas etiquetas en el HTML antes de que arranque React.
const site = "https://finanzas.dragner.net/";
const tools: Record<string, { title: string; description: string }> = {
  "/portfoliocreator/": {
    title: "Planificador de cartera de fondos indexados",
    description: "Crea una cartera de fondos indexados según tu horizonte y perfil de riesgo. Compara distribuciones y simula tus aportaciones iniciales y mensuales.",
  },
  "/listadofondos/": {
    title: "Comparador de fondos de inversión y planes de pensiones",
    description: "Compara rentabilidad, comisiones, volatilidad y ratios de Sharpe y Sortino. Filtra los fondos y planes de pensiones por tipo de activo, enfoque y gestión.",
  },
  "/fondoemergencia/": {
    title: "Calculadora de fondo de emergencia",
    description: "Estima cuántos meses de gastos esenciales cubrir y cuánto dinero ahorrar para imprevistos según tu situación laboral y familiar.",
  },
  "/comparadorhipotecas/": {
    title: "Comparador de hipotecas con y sin bonificaciones",
    description: "Compara la cuota, la TAE y el coste total de hasta diez ofertas hipotecarias. Calcula si te compensan los seguros y otros productos vinculados.",
  },
  "/comprarvsalquilar/": {
    title: "Comprar o alquilar vivienda en España · Calculadora",
    description: "Compara el patrimonio al comprar una vivienda o alquilar e invertir la diferencia. Ajusta la hipoteca, los impuestos de compra y la rentabilidad esperada.",
  },
  "/planvsfondo/": {
    title: "Plan de pensiones o fondo de inversión · IRPF 2026",
    description: "Compara el importe neto al rescatar un plan de pensiones o un fondo de inversión. Simula el efecto del IRPF de 2026 y de reinvertir el ahorro fiscal.",
  },
};

export function toolSeo() {
  let base: string;
  return {
    name: "tool-seo",
    configResolved(config: { base: string }) {
      base = config.base;
    },
    transformIndexHtml() {
      if (!tools[base]) throw new Error("Faltan metadatos para " + base);
      const { title, description } = tools[base];
      const url = new URL(base, site).href;
      const image = new URL(`/og/${base.slice(1, -1)}.png`, site).href;
      const graph = [
        {
          "@type": "WebApplication", "@id": url + "#app", name: title, url, description, image,
          applicationCategory: "FinanceApplication", operatingSystem: "Web",
          inLanguage: ["es", "en"], isAccessibleForFree: true,
          offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
          author: { "@type": "Person", "@id": "https://dragner.net/#person", name: "David González", url: "https://dragner.net/" },
          isPartOf: { "@id": site + "#website" },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: site },
            { "@type": "ListItem", position: 2, name: title, item: url },
          ],
        },
      ];
      return [
        { tag: "title", children: title },
        { tag: "link", attrs: { rel: "canonical", href: url } },
        { tag: "meta", attrs: { name: "description", content: description } },
        { tag: "meta", attrs: { name: "author", content: "David González" } },
        ...Object.entries({
          "og:type": "website", "og:locale": "es_ES", "og:site_name": "Finanzas · David González",
          "og:url": url, "og:title": title, "og:description": description, "og:image": image,
          "og:image:width": "1200", "og:image:height": "630", "og:image:alt": title,
        }).map(([property, content]) => ({ tag: "meta", attrs: { property, content } })),
        ...Object.entries({
          "twitter:card": "summary_large_image", "twitter:title": title,
          "twitter:description": description, "twitter:image": image,
        }).map(([name, content]) => ({ tag: "meta", attrs: { name, content } })),
        {
          tag: "script", attrs: { type: "application/ld+json" },
          children: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
        },
      ].map(tag => ({ ...tag, injectTo: "head" as const }));
    },
  };
}
