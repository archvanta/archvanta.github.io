import { parseHash, type Route } from "./router";
import { getLinkLocale, pathFor } from "./paths";
import type { Locale } from "./types";
export type BrandPage =
  | "home"
  | "guest"
  | "studio"
  | "work"
  | "drawings"
  | "ventures"
  | "venture"
  | "expertise"
  | "projects"
  | "project"
  | "lab"
  | "model"
  | "portfolio"
  | "about"
  | "contact"
  | "search"
  | "private"
  | "not-found";
export type AppRoute =
  | { kind: "editorial"; route: Route }
  | { kind: "brand"; page: BrandPage; slug?: string; params: URLSearchParams };
/**
 * A link to a page of this site, in the language on screen: `brandHref('/work/x')` → `/work/x/` (or `/fa/work/x/`).
 * Older names (projects, portfolio, expertise, lab) are written as the page they became.
 */
export function brandHref(
  path = "/",
  params?: Record<string, string | undefined>,
  locale: Locale = getLinkLocale(),
) {
  const q = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v) q.set(k, v);
  });
  return pathFor(canonicalRoute(path) + (q.size ? "?" + q : ""), locale);
}

/**
 * The one address of a page: `/projects/x` → `/work/x`, `/portfolio` and `/expertise/...` → `/about`, `/lab` →
 * `/ventures`, `/home` → `/`. Query kept. Anything else is returned unchanged.
 */
export function canonicalRoute(route: string): string {
  const [path = "/", query = ""] = route.replace(/^#/, "").split("?", 2);
  const segs = path.split("/").filter(Boolean);
  const [head, slug] = segs;
  let out = path.replace(/\/+$/, "") || "/";
  if (!head || ["home", "perspective", "systems", "process"].includes(head)) out = "/";
  else if (head === "projects") out = slug ? (REMOVED_PROJECTS.has(slug) ? "/work" : `/work/${slug}`) : "/work";
  else if (head === "work" && slug && REMOVED_PROJECTS.has(slug)) out = "/work";
  else if (head === "expertise" || head === "portfolio") out = "/about";
  else if (head === "lab" && (!slug || REMOVED_MODELS.has(slug))) out = "/ventures";
  return out + (query ? `?${query}` : "");
}
const REMOVED_PROJECTS = new Set(["tennis-volleyball-complex"]);
const REMOVED_MODELS = new Set(["obj-tennis-volleyball-complex"]);
export function appRoute(hash: string): AppRoute {
  const raw = hash.replace(/^#/, "") || "/";
  const [path = "/", query = ""] = raw.split("?");
  const params = new URLSearchParams(query);
  const [head, slug] = path
    .split("/")
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });
  if (head === "frontier") return { kind: "editorial", route: parseHash(hash) };
  if (!head || ["home", "perspective", "systems", "process"].includes(head))
    return { kind: "brand", page: "home", params };
  // Projects taken off the site at the owner's request: old links land on the Work index.
  if ((head === "work" || head === "projects") && slug && REMOVED_PROJECTS.has(slug))
    return { kind: "brand", page: "work", params };
  if (head === "work" || head === "projects")
    return { kind: "brand", page: slug ? "project" : "work", slug, params };
  if (head === "drawings") return { kind: "brand", page: "drawings", slug, params };
  if (head === "ventures")
    return { kind: "brand", page: slug ? "venture" : "ventures", slug, params };
  if (head === "lab" && slug && REMOVED_MODELS.has(slug)) return { kind: "brand", page: "ventures", params };
  if (head === "lab")
    return slug
      ? { kind: "brand", page: "model", slug, params }
      : { kind: "brand", page: "ventures", params };
  // Older links: the expertise and portfolio pages became the about page.
  if (head === "expertise" || head === "portfolio")
    return { kind: "brand", page: "about", params };
  if (head === "private") return { kind: "brand", page: "private", params };
  if (["about", "contact", "search", "guest", "studio"].includes(head || ""))
    return { kind: "brand", page: head as BrandPage, slug, params };
  // Old root FRONTIER aliases (#/story/<day>/<id>, #/picks/weekly, …) still reach FRONTIER; anything else is not a page.
  const editorial = parseHash(hash);
  if (editorial.name !== "not-found") return { kind: "editorial", route: editorial };
  return { kind: "brand", page: "not-found", params };
}
