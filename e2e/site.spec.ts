import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BRAND_ROUTES = [
  "/",
  "/guest/",
  "/studio/",
  "/work/",
  "/work/the-last-shadow-of-time/",
  "/work/two-level-facility/",
  "/drawings/",
  "/about/",
  "/ventures/",
  "/ventures/frontier/",
  "/contact/",
];

async function prefs(page: Page, locale: string, theme = "dark") {
  await page.addInitScript(
    ([l, t]) => {
      // Seed once per tab so reloads keep what the test changed.
      if (sessionStorage.getItem("e2e-seeded")) return;
      sessionStorage.setItem("e2e-seeded", "1");
      localStorage.setItem("signal-ai:locale", l);
      localStorage.setItem("signal-ai:theme", t);
    },
    [locale, theme],
  );
}

for (const locale of ["en", "fa"])
  for (const width of [360, 390, 768, 1024, 1440, 1920])
    test(`site routes render without overflow ${locale} ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await prefs(page, locale);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const route of BRAND_ROUTES) {
        await page.goto(route);
        await expect(page.locator("main h1"), route).toHaveCount(1);
        await expect(page.locator(".sx-header-in .sx-brand")).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
          route,
        ).toBeLessThanOrEqual(1);
      }
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "fa" ? "rtl" : "ltr");
      expect(errors).toEqual([]);
    });

for (const locale of ["en", "fa"])
  for (const theme of ["dark", "light"])
    for (const route of BRAND_ROUTES)
      test(`accessibility ${locale} ${theme} ${route}`, async ({ page }) => {
        await prefs(page, locale, theme);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(route);
        await expect(page.locator("main h1")).toHaveCount(1);
        await page.waitForLoadState("networkidle");
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        expect(
          result.violations.map((v) => ({
            id: v.id,
            nodes: v.nodes.map((n) => ({ target: n.target, message: n.failureSummary })),
          })),
        ).toEqual([]);
      });

test("header navigation marks the current section and links every page", async ({ page }) => {
  await page.goto("/guest/");
  await expect(page.locator("html")).toHaveAttribute("data-site", "brand");
  const nav = page.getByRole("navigation", { name: "Main" }).first();
  for (const [name, url, heading] of [
    ["Work", /\/work\/$/, /Work|Projects/],
    ["Drawings", /\/drawings\/$/, /Drawing/],
    ["About", /\/about\/$/, /About/],
    ["Ventures", /\/ventures\/$/, /Ventures/],
  ] as const) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(url);
    await expect(page.locator("main h1")).toContainText(heading);
    await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "page");
  }
  // Contact now uses the same rail as Work.
  const contact = nav.getByRole("link", { name: "Contact", exact: true });
  await contact.click();
  await expect(page).toHaveURL(/\/contact\/$/);
  await expect(page.locator("main h1")).toContainText(/Contact|talk/i);
  await expect(contact).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: "FRONTIER", exact: true }).click();
  // FRONTIER is its own site at /frontier/ (archvanta/frontier), not a copy inside this one
  await expect(page).toHaveURL(/\/frontier\/$/);
});

test("older links still land on the right pages, at their new addresses", async ({ page }) => {
  for (const [from, to, h1] of [
    ["/#/", "/", /ARCHVANTA/],
    ["/#/work", "/work/", /Work|Projects/],
    ["/#/work/the-last-shadow-of-time", "/work/the-last-shadow-of-time/", /The Last Shadow of Time/],
    ["/#/projects", "/work/", /Work|Projects/],
    ["/#/projects/the-last-shadow-of-time", "/work/the-last-shadow-of-time/", /The Last Shadow of Time/],
    ["/#/drawings?sheet=v38", "/drawings/?sheet=v38", /Drawing/],
    ["/#/portfolio", "/about/", /About/],
    ["/#/expertise", "/about/", /About/],
    ["/#/lab", "/ventures/", /Ventures/],
    ["/#/contact", "/contact/", /Contact|talk/i],
    ["/projects/the-last-shadow-of-time/", "/work/the-last-shadow-of-time/", /The Last Shadow of Time/],
  ] as const) {
    await page.goto(from);
    await expect(page, from).toHaveURL((u) => u.pathname + u.search + u.hash === to);
    await expect(page.locator("main h1"), from).toContainText(h1);
  }
});

test("built pages carry their content, head and language without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/fa/work/the-last-shadow-of-time/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("main h1")).toHaveText("آخرین سایه‌ی زمان");
  await expect(page).toHaveTitle("آخرین سایه‌ی زمان — ARCHVANTA");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://archvanta.github.io/fa/work/the-last-shadow-of-time/");
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute("href", "https://archvanta.github.io/work/the-last-shadow-of-time/");
  await expect(page.locator('link[hreflang="x-default"]')).toHaveCount(1);
  expect(await page.locator('script[type="application/ld+json"]').textContent()).toContain("CreativeWork");
  await page.goto("/");
  expect(await page.locator('script[type="application/ld+json"]').textContent()).toContain('"Person"');
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>https://archvanta.github.io/fa/work/the-last-shadow-of-time/</loc>");
  expect(sitemap).not.toContain("/search/");
  await context.close();
});

test("the app takes over a built page without a loading flash or errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/work/the-last-shadow-of-time/");
  await expect(page.locator("main h1")).toHaveText("The Last Shadow of Time");
  await expect(page.locator("main .skeleton, main [aria-busy='true']")).toHaveCount(0);
  await page.locator(".sx-header-in").getByRole("link", { name: "Work", exact: true }).click();
  await expect(page).toHaveURL(/\/work\/$/);
  await expect(page.locator("main h1")).toContainText(/Work|Projects/);
  await page.goBack();
  await expect(page).toHaveURL(/\/work\/the-last-shadow-of-time\/$/);
  expect(errors).toEqual([]);
});

test("an address that is no page says so", async ({ page }) => {
  await page.goto("/no-such-page/");
  await expect(page.locator("main h1")).toHaveText("Page not found");
});

test("the tennis and volleyball complex is gone; old links land on Work", async ({ page, request }) => {
  for (const f of ["tv-01.webp", "tv-02.webp", "tv-04.webp", "tv-b1.webp"]) {
    const r = await request.get(`/work-media/images/${f}`);
    expect(r.status() === 404 || !(r.headers()["content-type"] || "").startsWith("image/")).toBeTruthy();
  }
  await page.goto("/#/work/tennis-volleyball-complex");
  await expect(page.locator("main h1")).toContainText(/Work|Projects/);
  for (const path of ["/", "/work/", "/drawings/"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const html = await page.content();
    expect(html, path).not.toMatch(/tennis|volleyball|\/tv-/i);
  }
  // Search echoes the query (input, links to the same search); it must find nothing.
  await page.goto("/search/?q=tennis");
  await page.waitForLoadState("networkidle");
  expect(await page.locator(".av-search-results").first().innerHTML()).not.toMatch(/volleyball|\/tv-|work\//i);
});

test("work index filters projects and opens a project with its story, drawings and gallery", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/work/");
  const cards = page.getByTestId("work-card");
  await expect(cards).toHaveCount(9);
  const filters = page.locator(".sx-filter button");
  await filters.nth(1).click();
  await expect(filters.nth(1)).toHaveAttribute("aria-pressed", "true");
  expect(await cards.count()).toBeLessThan(9);
  await filters.first().click();
  await expect(cards).toHaveCount(9);
  await page.getByRole("link", { name: /The Last Shadow of Time/ }).first().click();
  await expect(page).toHaveURL(/\/work\/the-last-shadow-of-time\/$/);
  await expect(page.locator("main h1")).toHaveText("The Last Shadow of Time");
  await expect(page.getByTestId("project-credit")).toBeVisible();
  await expect(page.getByTestId("project-context")).toHaveText("Academic project");
  await expect(page.locator(".sx-facts dt").first()).toHaveText("Context");
  await expect(page.getByTestId("project-pdf")).toBeVisible();
  await expect(page.locator(".sx-story-part").first()).toBeVisible();
  await expect(page.getByTestId("plan-viewer")).toBeVisible();
  const shots = page.locator(".sx-gallery button");
  expect(await shots.count()).toBeGreaterThan(6);
  await shots.first().click();
  const box = page.locator("dialog.sx-lightbox");
  await expect(box).toBeVisible();
  const zoom = box.getByTestId("lightbox-zoom");
  await zoom.click();
  await expect(zoom).toHaveAttribute("aria-pressed", "true");
  await expect(box.locator("figure.is-zoomed")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(box.locator("figure.is-zoomed")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(page.locator(".sx-next a, a.sx-next").first()).toBeVisible();
});

test("physical education faculty: Work card, labelled AI cover, drawings without floor plans, Persian, search", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/work/");
  const card = page.getByTestId("work-card").filter({ hasText: "Faculty of Physical Education" });
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId("ai-cover")).toHaveText("AI concept image");
  await card.click();
  await expect(page).toHaveURL(/\/work\/physical-education-faculty\/$/);
  await expect(page.locator("main h1")).toHaveText("Faculty of Physical Education");
  await expect(page.getByTestId("ai-cover")).toBeVisible();
  await expect(page.locator(".sx-facts")).toContainText("+12.00");
  await expect(page.getByTestId("plan-viewer")).toBeVisible();
  // six drawings: two elevations, three sections and the site plan; no floor plans yet
  await expect(page.locator("header.sx-sec-head", { has: page.locator("#sx-proj-drawings") }).locator(".sx-mono")).toHaveText("6");
  const html = await page.content();
  expect(html).not.toMatch(/Plan — level|Ground floor plan|Basement plan/i);
  await expect(page.locator(".sx-gallery button")).toHaveCount(2);
  await page.goto("/search/?q=physical");
  await expect(page.locator(".av-search-results").first()).toContainText("Faculty of Physical Education");
});

for (const locale of ["fa", "en"]) {
  test(`studio fits laptop screens without spilling sideways (${locale})`, async ({ page }) => {
    await prefs(page, locale, "dark");
    for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900], [1536, 864], [1024, 683], [960, 640], [853, 512]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/studio/");
      await page.waitForLoadState("networkidle");
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const hero = box("[data-testid=hero-hall]");
        const h1 = box("main h1");
        return { sw: document.documentElement.scrollWidth, vw, hero: [hero.left, hero.right, hero.bottom], h1: [h1.left, h1.right] };
      });
      const label = `${locale} ${width}x${height}`;
      expect(r.sw, label).toBeLessThanOrEqual(r.vw);
      for (const x of [r.hero[0], r.h1[0]]) expect(x, label).toBeGreaterThanOrEqual(0);
      for (const x of [r.hero[1], r.h1[1]]) expect(x, label).toBeLessThanOrEqual(r.vw);
      // side-by-side layouts keep the whole picture, caption and thumbnails on the first screen
      if (width > 900) expect(r.hero[2], label).toBeLessThanOrEqual(height);
    }
  });
}

test("big display lines stay in English on the Persian site", async ({ page }) => {
  await prefs(page, "fa", "dark");
  await page.goto("/studio/");
  const h1 = page.locator("main h1");
  await expect(h1).toHaveAttribute("lang", "en");
  await expect(h1).toHaveText("Architecture,drawnwith intent.");
  expect(await h1.locator(".sx-serif").evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Instrument Serif");
  const cta = page.locator("#sx-cta-title");
  await expect(cta).toHaveAttribute("lang", "en");
  await expect(cta).toContainText("Let’s draw");
  for (const el of [h1, cta]) {
    const fit = await el.evaluate((e) => e.scrollWidth <= e.clientWidth + 1);
    expect(fit).toBeTruthy();
  }
  await expect(page.locator(".sx-cover-intro")).toContainText("محمدامین");
});

test("physical education faculty reads in Persian", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("archvanta:unified-preferences:v1", "1"); localStorage.setItem("signal-ai:locale", "fa"); });
  await page.goto("/work/physical-education-faculty/");
  await expect(page.locator("main h1")).toHaveText("دانشکده تربیت بدنی");
  await expect(page.getByTestId("ai-cover")).toHaveText("تصویر مفهومی هوش مصنوعی");
});

test("plan viewer zooms, fits, switches sheets and keeps the sheet in the URL", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/drawings/");
  await expect(page.locator("html")).toHaveAttribute("data-app", "ready");
  const viewer = page.getByTestId("plan-viewer");
  const zoom = viewer.getByTestId("zoom-level");
  await expect(zoom).toHaveText(/\d+%/);
  const start = parseInt((await zoom.textContent()) ?? "0", 10);
  await viewer.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(async () => parseInt((await zoom.textContent()) ?? "0", 10)).toBeGreaterThan(start);
  await viewer.getByRole("button", { name: "Fit to view" }).click();
  await expect.poll(async () => parseInt((await zoom.textContent()) ?? "0", 10)).toBe(start);
  // Keyboard: focus the stage and zoom with +.
  await viewer.locator(".sx-stage").focus();
  await page.keyboard.press("+");
  await expect.poll(async () => parseInt((await zoom.textContent()) ?? "0", 10)).toBeGreaterThan(start);
  await page.keyboard.press("0");
  await expect.poll(async () => parseInt((await zoom.textContent()) ?? "0", 10)).toBe(start);
  // Wheel zoom stays inside the viewer and does not scroll the page.
  const y = await page.evaluate(() => scrollY);
  await viewer.locator(".sx-stage").hover();
  await page.mouse.wheel(0, -400);
  await expect.poll(async () => parseInt((await zoom.textContent()) ?? "0", 10)).toBeGreaterThan(start);
  expect(await page.evaluate(() => scrollY)).toBe(y);
  // Blueprint ink toggle.
  const ink = viewer.getByRole("button", { name: /ink|blueprint/i });
  await ink.click();
  await expect(viewer).toHaveAttribute("data-ink", "blueprint");
  // Choosing a sheet updates the deep link, which survives a reload.
  const second = viewer.locator(".sx-sheets li button").nth(1);
  await second.click();
  await expect(second).toHaveAttribute("aria-current", "true");
  await expect(page).toHaveURL(/\/drawings\/\?sheet=/);
  const url = page.url();
  await page.reload();
  expect(page.url()).toBe(url);
  await expect(page.getByTestId("plan-viewer").locator(".sx-sheets li button").nth(1)).toHaveAttribute("aria-current", "true");
});

test("Persian layout is right-to-left with Persian copy and fonts", async ({ page }) => {
  await prefs(page, "fa", "light");
  await page.goto("/work/the-last-shadow-of-time/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("main h1")).toHaveText("آخرین سایه‌ی زمان");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.locator("main h1").evaluate((e) => getComputedStyle(e).fontFamily)).toContain("Estedad");
  await page.locator(".sx-header .sx-lang").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveURL(/\/work\/the-last-shadow-of-time\/$/);
  expect(await page.locator("main h1").evaluate((e) => getComputedStyle(e).fontFamily)).toContain("Manrope");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(await page.evaluate(() => localStorage.getItem("signal-ai:locale"))).toBe("en");
});

test("Persian pages use Persian digits and commas, and hide internal sheet codes", async ({ page }) => {
  await prefs(page, "fa", "dark");
  for (const path of ["/", "/work/", "/drawings/", "/work/the-last-shadow-of-time/"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    const text = await page.locator("main").innerText();
    // A Latin comma right after a Persian word, or a Latin digit right before/after Persian text.
    expect(text, path).not.toMatch(/[\u0600-\u06FF]\s*,/);
    expect(text, path).not.toMatch(/[\u0600-\u06FF] · [0-9]/);
    expect(text, path).not.toMatch(/\b(v\d{2}|ls-[a-z]+|pe-[a-z-]+)\b/i);
  }
  await expect(page.locator(".sx-header .sx-lang")).toHaveAccessibleName(/تغییر زبان به انگلیسی/);
});

test("theme toggle switches and persists", async ({ page }) => {
  await prefs(page, "en", "dark");
  await page.goto("/about/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /light/i }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("mobile menu opens as a dialog, traps focus and closes back to its button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guest/");
  const opener = page.locator(".sx-menu-btn");
  await opener.click();
  const drawer = page.locator("dialog.sx-drawer");
  await expect(drawer).toBeVisible();
  await expect(opener).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await drawer.getByRole("link", { name: /Drawings/ }).click();
  await expect(page).toHaveURL(/\/drawings\/$/);
  await expect(drawer).toBeHidden();
});

test("about page offers the résumé PDF and describes data-center skills without project drawings", async ({ page }) => {
  await page.goto("/about/");
  const resume = page.locator(".studio-resume-link");
  await expect(resume).toHaveAttribute("href", /MohammadAmin_Sadeghi_Resume\.pdf$/);
  const response = await page.request.get("/documents/MohammadAmin_Sadeghi_Resume.pdf");
  expect(response.status()).toBe(200);
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.locator(".sx-capability")).toBeVisible();
  await expect(page.locator(".sx-capability img")).toHaveCount(0);
});

test("data-center projects lead the detailed work archive as redacted text with no drawings yet", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/work/?view=archive");
  const group = page.getByTestId("work-dc");
  await expect(group).toBeVisible();
  await expect(group.getByTestId("work-card")).toHaveCount(6);
  // client entries carry no pictures; the only images in the group are the labelled AI concept views
  await expect(group.getByTestId("work-card").locator("img")).toHaveCount(0);
  const groupImgs = await group.locator("img").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).getAttribute("src") ?? ""));
  expect(groupImgs.every((s) => s.startsWith("/images/data-hall/"))).toBe(true);
  // The data-center group comes before every other project.
  const first = await page.getByTestId("work-card").first().getAttribute("href");
  expect(first).toBe("/work/modular-data-centre/");
  for (const slug of [
    "modular-data-centre",
    "two-level-facility",
    "technical-level-48-racks",
    "rack-room-reorganisation",
    "existing-hall-conversion",
    "data-hall-retrofit",
  ]) {
    await page.goto(`/work/${slug}/`);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.getByTestId("project-redacted")).toBeVisible();
    await expect(page.locator("main article img")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/telecom|insurance|noor/i);
    // The preview server answers unknown paths with the app shell, so check the type.
    const res = await page.request.get(`/work-media/images/pp-${slug}-01.webp`);
    expect(res.headers()["content-type"] ?? "", slug).not.toContain("image");
  }
  await page.goto("/drawings/");
  const ids = await page.locator(".sx-sheets li small").allTextContents();
  expect(ids.join(" ")).not.toMatch(/data-hall|rack/i);
});

test("ventures link FRONTIER inside the site and the other products outside it", async ({ page }) => {
  await page.goto("/ventures/");
  await expect(page.locator(".sx-venture")).toHaveCount(4);
  const external = page.locator(".sx-venture[target=_blank]");
  for (const a of await external.all()) await expect(a).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.locator('.sx-venture[href="https://archvanta.github.io/cheghad/"]')).toHaveCount(1);
  await page.locator(".sx-venture--lead").click();
  await expect(page).toHaveURL(/\/ventures\/frontier\/$/);
  await expect(page.getByTestId("frontier-stats")).toBeVisible();
  await page.getByRole("link", { name: /Open FRONTIER|Visit FRONTIER|Open the site/i }).first().click();
  await expect(page).toHaveURL(/\/frontier\/$/);
});

test("global search covers portfolio and FRONTIER articles", async ({ page }) => {
  await page.goto("/search/?q=museum");
  await expect(page.locator(".av-search-results").first()).toContainText("The Last Shadow of Time");
  await page.goto("/search/?q=OpenAI");
  await expect(page.locator(".av-search-results")).toContainText("FRONTIER");
  await page.locator(".av-search-results a").first().click();
  await expect(page).toHaveURL(/\/frontier\/#\/story\//);
});

test("search opens from the keyboard and understands both languages", async ({ page }) => {
  await page.goto("/");
  // The shortcut works once the page's script has started, so keep pressing until it does.
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(page).toHaveURL(/\/search\/$/, { timeout: 500 });
  }).toPass();
  await expect(page.locator("#global-query")).toBeFocused();
  await page.keyboard.type("تربیت بدنی");
  await page.keyboard.press("Enter");
  await expect(page.locator(".av-search-results").first()).toContainText("Faculty of Physical Education");
  await page.goto("/fa/work/");
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(page).toHaveURL(/\/fa\/search\/$/, { timeout: 500 });
  }).toPass();
  await page.goto("/fa/search/?q=" + encodeURIComponent("دیتا سنتر"));
  await expect(page.locator(".av-search-results").first()).toContainText("دیتاسنتر ماژولار");
  const hrefs = await page.locator(".av-search-results a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  expect(hrefs.join(" ")).not.toMatch(/\/work\/(threshold|coordination|infrastructure)\//);
});

test("old in-site FRONTIER addresses hand over to the standalone FRONTIER", async ({ page }) => {
  for (const [from, to] of [
    ["/#/frontier/", "/frontier/"],
    ["/#/frontier/picks/weekly", "/frontier/#/picks/weekly"],
    ["/#/frontier/explore?q=OpenAI", "/frontier/#/explore?q=OpenAI"],
    ["/#/frontier/story/2026-10-28/abcdef0123456789", "/frontier/#/story/2026-10-28/abcdef0123456789"],
    ["/#/picks/weekly", "/frontier/#/picks/weekly"],
    ["/#/saved", "/frontier/#/saved"],
  ] as const) {
    await page.goto(from);
    await expect(page, from).toHaveURL((u) => u.pathname + u.search + u.hash === to);
  }
});

test("3D models stay behind an explicit request", async ({ page }) => {
  const glb: string[] = [];
  page.on("request", (r) => {
    if (/\.(glb|obj)$/i.test(r.url())) glb.push(r.url());
  });
  await page.goto("/ventures/");
  const model = page.locator('a[href^="/lab/"]').first();
  await expect(model).toBeVisible();
  expect(glb).toEqual([]);
  await model.click();
  await expect(page).toHaveURL(/\/lab\//);
  await expect(page.locator("main h1")).toHaveCount(1);
});

test("social and icon metadata point at the new brand files", async ({ page }) => {
  await page.goto("/");
  for (const path of ["/archvanta-icon.svg", "/favicon.png", "/apple-touch-icon.png", "/social-preview.png"]) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(200);
  }
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute("href", /archvanta-icon\.svg/);
  await expect(page).toHaveTitle(/ARCHVANTA/);
});

test("studio overview leads with one headline, the four data hall views and the two featured projects", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio/");
  await expect(page.locator("main h1")).toHaveCount(1);
  // the headline the owner approved: three lines, the last word in the italic serif accent
  const h1 = page.locator("main h1");
  await expect(h1.locator(".sx-line")).toHaveCount(3);
  await expect(h1).toHaveText("Architecture,drawnwith intent.");
  const accent = h1.locator(".sx-serif");
  await expect(accent).toHaveText("intent.");
  expect(await accent.evaluate((el) => [getComputedStyle(el).fontStyle, getComputedStyle(el).fontFamily])).toEqual(["italic", expect.stringContaining("Instrument Serif")]);
  expect(await page.locator(".sx-brand .sx-wordmark").first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Geist");
  const hero = page.getByTestId("hero-hall");
  await expect(hero.getByText("AI-generated concept views")).toBeVisible();
  await expect(hero.getByText("01 / 04", { exact: true })).toBeVisible();
  await expect(hero.locator(".sx-hero-hall-thumbs button")).toHaveCount(4);
  await hero.getByRole("button", { name: "Next view" }).click();
  await expect(hero.getByText("02 / 04", { exact: true })).toBeVisible();
  await expect(hero.locator(".sx-hero-hall-thumbs button").nth(1)).toHaveAttribute("aria-current", "true");
  await hero.locator(".sx-hall-open").click();
  await expect(page.locator("dialog.sx-hall-viewer")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.sx-hall-viewer")).toHaveCount(0);
  await expect(page.locator(".pmc, .pmc-static")).toHaveCount(2);
  await expect(page.getByTestId("plan-viewer")).toHaveCount(0);
  const map = page.getByTestId("site-map");
  await expect(map.locator("a")).toHaveCount(6);
  await page.getByRole("link", { name: "What is on this site" }).click();
  await expect(map).toBeInViewport();
  await map.getByRole("link", { name: /Drawings/ }).click();
  await expect(page).toHaveURL(/\/drawings\/$/);
});

test("data hall: Home opens the four views on Work, the viewer closes back, and Back restores Home", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio/");
  const dc = page.getByTestId("home-dc");
  await dc.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await dc.getByRole("link", { name: "View all four images" }).click();
  await expect(page).toHaveURL(/\/work\/\?view=data-hall$/);
  const heading = page.getByRole("heading", { name: "Inside a data hall" });
  await expect(heading).toBeFocused();
  const gallery = page.getByTestId("data-hall");
  await expect(gallery).toHaveCount(1);
  // the gallery sits in the data center area, above the client entries, and is not a project card
  const order = await page.evaluate(() => {
    const g = document.querySelector('[data-testid="data-hall"]')!;
    const firstCard = document.querySelector('[data-testid="work-dc"] [data-testid="work-card"]')!;
    return !!(g.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(order).toBe(true);
  await expect(page.getByTestId("work-dc").getByTestId("work-card")).toHaveCount(6);
  const thumbs = gallery.locator(".sx-hall-thumbs button");
  const seen = new Set<string>();
  for (let i = 0; i < 4; i++) {
    await thumbs.nth(i).click();
    await expect(thumbs.nth(i)).toHaveAttribute("aria-current", "true");
    seen.add(await gallery.locator(".sx-hall-active img").evaluate((e) => (e as HTMLImageElement).currentSrc.replace(/-\d+\.(webp|jpg)$/, "")));
  }
  expect(seen.size).toBe(4);
  await thumbs.nth(0).click();
  await gallery.locator(".sx-hall-open").click();
  const viewer = page.locator("dialog.sx-hall-viewer");
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole("button", { name: "Close viewer" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByText("Between the rows")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(gallery.locator(".sx-hall-open")).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/\/studio\/$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before - 40);
});

test("studio overview shows a live strip of FRONTIER stories that open on FRONTIER", async ({ page }) => {
  await page.goto("/studio/");
  const strip = page.getByTestId("home-frontier");
  await expect(strip.getByRole("heading", { name: "Latest from FRONTIER" })).toBeVisible();
  const items = strip.locator(".sx-news-item");
  await expect(items).toHaveCount(4);
  await expect(items.first().locator("a")).toHaveAttribute("href", /^\/frontier\/#\/story\/\d{4}-\d{2}-\d{2}\/[0-9a-f]+$/);
  await expect(strip.getByRole("link", { name: /Open FRONTIER/ })).toHaveAttribute("href", "/frontier/");
  await expect(page.locator(".sx-nav a[href='/frontier/'] .sx-nav-live")).toHaveCount(1);
});
