import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { SiteHeader, SiteFooter } from "./site/SiteChrome";
import "./site/site.css";
import "./site/redesign.css";
import './site/frontier-look.css';
import { AccountToast } from "./components/account/AccountToast";
import { Loading } from "./components/States";
import { AccountProvider } from "./lib/account/AccountProvider";
import type { AccountConfig } from "./lib/account/config";
import type { AccountBackend } from "./lib/account/types";
import { createDataSource, type DataSource } from "./lib/data";
import { DataProvider } from "./lib/dataContext";
import { useI18n } from "./lib/i18n";
import { useHash, routePath } from "./lib/router";
import { appRoute } from "./lib/unifiedRouter";
import { focusSection } from "./lib/focus";
import { syncThemeColor } from "./lib/theme";
import { projectCatalog } from "./content/catalog";
import { restoreScroll, useSmoothScroll } from "./lib/smoothScroll";
import { claimEntry } from "./lib/historyEntry";
import { frontierUrlFromHash } from "./lib/frontierLink";
const SitePages = lazy(() => import("./site/SitePages"));
export function App({
  source,
  account,
}: {
  source?: DataSource;
  account?: { config?: AccountConfig; backend?: AccountBackend };
}) {
  const data = useMemo(() => source ?? createDataSource(), [source]);
  const { t, locale } = useI18n();
  const hash = useHash();
  const route = useMemo(() => appRoute(hash), [hash]);
  const positions = useRef(new Map<string, number>());
  const path = routePath(hash);
  useSmoothScroll();
  const shownPath = useRef<string | null>(null);
  useLayoutEffect(() => {
    // New visits start at the top; Back/Forward return to the position saved for that history entry.
    const { key, fresh } = claimEntry();
    if (shownPath.current !== path) restoreScroll(fresh ? 0 : positions.current.get(key) || 0);
    shownPath.current = path;
    const record = () => positions.current.set(key, window.scrollY);
    window.addEventListener("scroll", record, { passive: true });
    return () => window.removeEventListener("scroll", record);
  }, [hash, path]);
  useLayoutEffect(() => {
    document.documentElement.dataset.site = route.kind;
    syncThemeColor();
  }, [route.kind]);
  useEffect(() => {
    const label =
      route.kind === "editorial"
        ? "FRONTIER | News & Insights — ARCHVANTA"
        : route.page === "project"
          ? `${projectCatalog(locale).find((p) => p.slug === route.slug)?.title || "Project"} — ARCHVANTA`
          : route.page === "home"
            ? "ARCHVANTA — MohammadAmin Sadeghi, architectural designer"
            : `${route.page === "venture" && route.slug === "frontier" ? "FRONTIER" : route.page.charAt(0).toUpperCase() + route.page.slice(1)} — ARCHVANTA`;
    document.title = label;
  }, [route, locale]);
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
              <FrontierHandover hash={hash} />
            )}
          </Suspense>
        </main>
        <SiteFooter />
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
