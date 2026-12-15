import './styles/utilities.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App, SitePages } from './App';
import { I18nProvider } from './lib/i18n';
import { initMotion } from './lib/motion';
import { initTheme } from './lib/theme';

initTheme();
initMotion();

const container = document.getElementById('root')!;
const app = (
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
);

/*
 * Built pages arrive as HTML rendered from this same app (scripts/prerender.mjs). React hydrates that HTML in place,
 * so what is on screen stays on screen. The page code is loaded first so nothing waits on a loading state. With a
 * query (e.g. /drawings/?sheet=v38) the page differs from the built HTML, so it is rendered fresh instead.
 */
async function start() {
  const built = container.dataset.prerendered;
  if (built) {
    const needsLegacy = /^\/(fa\/)?(search|lab)\//.test(window.location.pathname);
    await Promise.all([
      SitePages.preload(),
      needsLegacy ? import('./site/SitePages').then((m) => m.LegacyBrandPages.preload()) : null,
    ]).catch(() => undefined);
  }
  if (built === window.location.pathname && !window.location.search) hydrateRoot(container, app);
  else createRoot(container).render(app);
}

void start();
