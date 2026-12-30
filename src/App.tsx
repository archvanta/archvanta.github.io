import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { SiteHeader, SiteFooter } from "./site/SiteChrome";
import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "./site/site.css";
import "./site/redesign.css";
import './site/frontier-look.css';
import './site/explore.css';
import { AccountToast } from "./components/account/AccountToast";
import { Loading } from "./components/States";
import { AccountProvider } from "./lib/account/AccountProvider";
import type { AccountConfig } from "./lib/account/config";
import type { AccountBackend } from "./lib/account/types";
import { createDataSource, type DataSource } from "./lib/data";
import { DataProvider } from "./lib/dataContext";
import { useI18n } from "./lib/i18n";
import { go, interceptLinks, routePath, useRoute } from "./lib/router";
import { pathFor } from "./lib/paths";
import { applyHead } from "./lib/head";
import { pageMeta } from "./site/meta";
import { appRoute, canonicalRoute } from "./lib/unifiedRouter";
import { focusSection } from "./lib/focus";
import { syncThemeColor } from "./lib/theme";
import { restoreScroll, useSmoothScroll } from "./lib/smoothScroll";
import { claimEntry } from "./lib/historyEntry";
import { frontierUrlFromHash } from "./lib/frontierLink";
import { preloadable } from "./lib/preloadable";
export const SitePages = preloadable(() => import("./site/SitePages"));
export function App({
  source,
  account,
}: {
  source?: DataSource;
  account?: { config?: AccountConfig; backend?: AccountBackend };
}) {
  const data = useMemo(() => source ?? createDataSource(), [source]);
  const { t, locale } = useI18n();
  const current = useRoute();
  const route = useMemo(() => appRoute(current), [current]);
  const positions = useRef(new Map<string, number>());
  const path = routePath(current);
  // Same-site links navigate in place.
  useEffect(() => interceptLinks(), []);
  // Taking over a prerendered page ends with the first page effects (site/shared.tsx); never later than this.
  useEffect(() => {
    // Marks that the live app is on screen (tests and the prerender wait for it).
    document.documentElement.dataset.app = "ready";
    const t = window.setTimeout(() => delete document.documentElement.dataset.boot, 1500);
    return () => window.clearTimeout(t);
  }, []);
  // An older name of a page (/projects/x/, /portfolio/, /lab/) is shown at the page's one address.
  useEffect(() => {
    const canonical = canonicalRoute(current);
    if (canonical !== current && route.kind === "brand") go(pathFor(canonical, locale) + window.location.hash, true);
  }, [current, route.kind, locale]);
  // Keep native wheel, keyboard and touch scrolling on the cinematic entry.
  useSmoothScroll(!(route.kind === "brand" && route.page === "home"));
  const shownPath = useRef<string | null>(null);
  useLayoutEffect(() => {
    // New visits start at the top; Back/Forward return to the position saved for that history entry.
    const { key, fresh } = claimEntry();
    if (shownPath.current !== path) restoreScroll(fresh ? 0 : positions.current.get(key) || 0);
    shownPath.current = path;
    const record = () => positions.current.set(key, window.scrollY);
    window.addEventListener("scroll", record, { passive: true });
    return () => window.removeEventListener("scroll", record);
  }, [current, path]);
  useLayoutEffect(() => {
    document.documentElement.dataset.site = route.kind;
    syncThemeColor();
  }, [route.kind]);
  useEffect(() => applyHead(pageMeta(route, locale), locale), [route, locale]);
  return (
    <DataProvider source={data}>
      <AccountProvider config={account?.config} backend={account?.backend}>
        <button className="skip-link" onClick={() => focusSection("main")}>
          {t("skipToContent")}
        </button>
        {data.mode === "mock" && (
          <p className="mock-banner" role="note">
            {t("mock_banner")}
          </p>
        )}
        <SiteHeader route={route} />
        <main id="main" tabIndex={-1}>
          <Suspense
            fallback={
              <div className="container">
                <Loading rows={2} />
              </div>
            }
          >
            {route.kind === "brand" ? (
              <SitePages key={path} route={route} />
            ) : (
              <FrontierHandover hash={current} />
            )}
          </Suspense>
        </main>
        {!(route.kind === "brand" && (route.page === "home" || route.page === "guest")) && <SiteFooter />}
        <AccountToast />
      </AccountProvider>
    </DataProvider>
  );
}

/**
 * Old in-site FRONTIER addresses (#/frontier/..., #/picks/weekly, …) open the standalone FRONTIER at
 * /frontier/. The link stays on screen in case the redirect is blocked.
 */
function FrontierHandover({ hash }: { hash: string }) {
  const { locale } = useI18n();
  const target = frontierUrlFromHash(hash);
  useEffect(() => {
    // GitHub Pages serves the FRONTIER repository at /frontier/; never redirect from there (no loop).
    if (!window.location.pathname.startsWith("/frontier")) window.location.replace(target);
  }, [target]);
  return (
    <div className="sx-site">
      <p className="sx-wrap" style={{ paddingBlock: 64 }}>
        <a href={target}>{locale === "fa" ? "رفتن به FRONTIER" : "Go to FRONTIER"}</a>
      </p>
    </div>
  );
}
