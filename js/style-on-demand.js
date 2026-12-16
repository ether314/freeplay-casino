// A game's own stylesheet, loaded with the game instead of with every page (art lane, 2026-12-14).
// index.html links 112 stylesheets and every route downloads all of them: 303 KB of gzip, of which Gumdrop Falls' sheet is 17 KB and
// Blackjack's table 3.5 KB. A game module asks for its sheet at the top (`await needStyle('css/x.css')`): the module, and so the screen,
// is not ready until the sheet has loaded, so nothing is drawn unstyled. The link goes in before css/theme.css, which must stay last.
const asked = new Map();

/** Loads a stylesheet once. Resolves true when it has loaded, false when it failed or took over five seconds (the game still opens). */
export function needStyle(href) {
  if (asked.has(href)) return asked.get(href);
  const p = new Promise((resolve) => {
    if (typeof document === 'undefined') { resolve(false); return; }
    if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.getAttribute('href') === href)) { resolve(true); return; }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    const timer = setTimeout(() => resolve(false), 5000);
    link.onload = () => { clearTimeout(timer); resolve(true); };
    link.onerror = () => { clearTimeout(timer); resolve(false); };
    const theme = document.querySelector('link[rel="stylesheet"][href$="css/theme.css"]');
    if (theme) theme.before(link);
    else document.head.append(link);
  });
  asked.set(href, p);
  return p;
}
