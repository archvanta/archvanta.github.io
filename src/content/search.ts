import { expertise } from "../brand/lib/content";
import { portfolio, tr, creatorName } from "./portfolio";
import { copy, ventures } from "../site/content";
import { brandHref } from "../lib/unifiedRouter";
import type { Locale } from "../lib/types";

export interface LocalSearchResult {
  type: "project" | "expertise" | "lab" | "page";
  title: string;
  description: string;
  href: string;
}

/**
 * Folds the spellings people actually type into one form, so "جستجو" finds "جست‌وجو",
 * "ي/ك" find "ی/ک", "۴۸" finds "48" and "Data-Center" finds "data center".
 */
export function normalizeQuery(s: string): string {
  return s
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // Arabic diacritics and tatweel
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\u200c|\u200d|\u200e|\u200f/g, "") // ZWNJ, joiners, direction marks
    .replace(/[\s\-_/·—–|,.،:;()«»"'’]+/g, " ")
    .trim();
}

interface Entry {
  type: LocalSearchResult["type"];
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  /** Extra words that should find this entry (tools, places, years), in any language. */
  keywords?: string;
  /** A site path (for brandHref) or a full URL. */
  to: string;
}

const both = (text: string | undefined) => ({ en: text || "", fa: tr(text, "fa") });

/** Everything the site can find, in both languages. Only pages that exist are listed. */
function entries(): Entry[] {
  const nav = copy.nav;
  const pages: Entry[] = [
    { type: "page", title: nav.work, description: { en: "All projects", fa: "همهٔ پروژه‌ها" }, keywords: "projects portfolio work کارها نمونه کار", to: "/work" },
    { type: "page", title: nav.drawings, description: { en: "Drawing sheets and plans", fa: "شیت‌ها و پلان‌ها" }, keywords: "drawings plans sheets پلان نقشه شیت", to: "/drawings" },
    { type: "page", title: nav.about, description: { en: "About, experience and skills", fa: "درباره، سابقه و مهارت‌ها" }, keywords: `${creatorName.en} ${creatorName.fa} cv resume رزومه سابقه`, to: "/about" },
    { type: "page", title: nav.ventures, description: { en: "Digital products and tools", fa: "محصولات و ابزارهای دیجیتال" }, keywords: "ventures products apps اپ محصول", to: "/ventures" },
    { type: "page", title: nav.contact, description: { en: "Get in touch", fa: "راه‌های ارتباط" }, keywords: "contact email ایمیل ارتباط", to: "/contact" },
  ];
  const projects: Entry[] = portfolio.projects.map((p) => ({
    type: "project",
    title: both(p.title),
    description: both(p.summary),
    keywords: [p.category, tr(p.category, "fa"), p.status, tr(p.status, "fa"), p.year, p.role, p.discipline, tr(p.discipline, "fa"), ...(p.tools || [])]
      .filter(Boolean)
      .join(" "),
    to: "/work/" + p.slug,
  }));
  const fields: Entry[] = expertise.map((e) => ({
    type: "expertise",
    title: e.title,
    description: e.body,
    to: "/about",
  }));
  const lab: Entry[] = portfolio.objects.map((o) => ({
    type: "lab",
    title: both(o.title),
    description: both(o.description),
    keywords: o.type,
    to: "/lab/" + o.file,
  }));
  const products: Entry[] = ventures.map((v) => ({
    type: "lab",
    title: { en: v.name, fa: v.name },
    description: { en: v.kind.en, fa: v.kind.fa },
    keywords: `${v.body.en} ${v.body.fa}`,
    to: v.url,
  }));
  return [...projects, ...pages, ...fields, ...lab, ...products];
}

const squash = (s: string) => s.replace(/ /g, "");

/**
 * Searches projects, pages, fields of work and tools. A query in either language finds a
 * result (a Persian query on the English site works too); results are shown in `locale`.
 * Every word of the query must match; title matches rank first.
 */
export function localSearch(q: string, locale: Locale): LocalSearchResult[] {
  const words = normalizeQuery(q).split(" ").filter(Boolean);
  if (!words.length) return [];
  const scored: { r: LocalSearchResult; score: number; i: number }[] = [];
  entries().forEach((e, i) => {
    const title = normalizeQuery(`${e.title.en} ${e.title.fa}`);
    const hay = `${title} ${normalizeQuery(`${e.description.en} ${e.description.fa} ${e.keywords || ""}`)}`;
    // Spaces between Persian word parts are optional ("دیتاسنتر" = "دیتا سنتر").
    const has = (text: string, w: string) => text.includes(w) || squash(text).includes(w);
    if (!words.every((w) => has(hay, w))) return;
    const inTitle = words.filter((w) => has(title, w)).length;
    const internal = e.to.startsWith("/") && !e.to.startsWith("/frontier/");
    scored.push({
      r: {
        type: e.type,
        title: e.title[locale] || e.title.en,
        description: e.description[locale] || e.description.en,
        href: internal ? brandHref(e.to) : e.to,
      },
      score: inTitle * 10 + (normalizeQuery(e.title[locale] || "").startsWith(words[0] ?? "") ? 5 : 0),
      i,
    });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.r)
    .slice(0, 30);
}
