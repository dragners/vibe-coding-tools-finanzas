const $ = selector => document.querySelector(selector);
const spanishTitle = document.title;
const description = $('meta[name="description"]');
const spanishDescription = description.content;
const translations = Array.from(document.querySelectorAll('[data-en]'), node => ({
  node, es: node.textContent, en: node.dataset.en
}));
const light = $('#chip-theme-light');
const dark = $('#chip-theme-dark');
const languages = document.querySelectorAll('[data-lang]');
let posts = {};

function remember(key, value) {
  try { localStorage.setItem('finanzas.' + key, value); } catch {}
}

function updateTheme() {
  const resolved = theme || (media.matches ? 'dark' : 'light');
  root.dataset.theme = resolved;
  light.setAttribute('aria-pressed', resolved === 'light');
  dark.setAttribute('aria-pressed', resolved === 'dark');
  $('meta[name="theme-color"]').content = resolved === 'dark' ? '#0f172a' : '#0ea5e9';
}

function renderPosts() {
  const list = posts[lang] || [];
  const es = lang === 'es';
  const titles = es
    ? ['Notas, Reflexiones y Análisis', 'Último post', 'Dos últimos posts', 'Tres últimos posts']
    : ['Notes, Reflections and Analysis', 'Latest post', 'Two latest posts', 'Three latest posts'];
  $('#post-title').textContent = titles[list.length];
  $('#all').href = es ? '/notas/' : '/notas/en/';
  const date = new Intl.DateTimeFormat(es ? 'es-ES' : 'en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
  $('#recent').replaceChildren(...list.map((post, index) => {
    const link = $('#post').content.firstElementChild.cloneNode(true);
    link.href = post.href;
    link.querySelector('img').src = post.image;
    link.querySelector('h3').textContent = post.title;
    const time = link.querySelector('time');
    time.dateTime = post.date;
    time.textContent = date.format(new Date(post.date));
    if (list.length === 1) link.querySelector('p').textContent = post.description;
    else link.querySelector('p').remove();
    if (index === 0) link.querySelector('b').textContent = es ? 'Leer artículo' : 'Read article';
    else link.querySelector('span').remove();
    return link;
  }));
}

function updateLanguage() {
  root.lang = lang;
  const es = lang === 'es';
  translations.forEach(entry => { entry.node.textContent = entry[lang]; });
  document.title = es ? spanishTitle : 'Financial calculators and investment analysis · David González';
  description.content = es ? spanishDescription : 'Compare mortgages, weigh up buying versus renting and plan your portfolio. Free tools and personal insights on saving and investing in Spain.';
  light.setAttribute('aria-label', es ? 'Tema claro' : 'Light theme');
  dark.setAttribute('aria-label', es ? 'Tema oscuro' : 'Dark theme');
  $('.theme-switch').setAttribute('aria-label', es ? 'Selector de tema' : 'Theme');
  $('.lang-switch').setAttribute('aria-label', es ? 'Selector de idioma' : 'Language');
  languages.forEach(button => button.setAttribute('aria-pressed', button.dataset.lang === lang));
  renderPosts();
}

languages.forEach(button => button.addEventListener('click', () => {
  lang = button.dataset.lang;
  remember('lang', lang);
  updateLanguage();
}));
for (const [button, mode] of [[light, 'light'], [dark, 'dark']]) {
  button.addEventListener('click', () => {
    theme = mode;
    remember('theme', theme);
    updateTheme();
  });
}
media.addEventListener('change', updateTheme);
updateTheme();
updateLanguage();

// Keep the archive link usable even if the recent posts file is unavailable.
fetch('/notas/recientes.json').then(response => {
  if (!response.ok) throw new Error(response.statusText);
  return response.json();
}).then(data => {
  posts = data;
  renderPosts();
}).catch(error => console.warn('No se pudieron cargar los posts recientes', error));
