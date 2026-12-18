import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The mock build uses an in-browser stand-in (src/site/private/backend.ts, createMockBackend):
// owner (admin), guest (viewer) and stranger (not invited), password "mock-password".

async function signIn(page: Page, username: string, password = "mock-password") {
  await page.goto("/private/");
  const form = page.getByTestId("private-login");
  await expect(form).toBeVisible();
  await form.locator('input[name="username"]').fill(username);
  await form.locator('input[name="password"]').fill(password);
  await form.getByRole("button", { name: /sign in/i }).click();
}

test("the Work page and footer lead to the private area", async ({ page }) => {
  await page.goto("/work/");
  await expect(page.getByTestId("private-entry").first()).toHaveAttribute("href", "/private/");
  await expect(page.getByTestId("footer-private")).toHaveAttribute("href", "/private/");
});

test("private page is not indexed and passes axe", async ({ page }) => {
  await page.goto("/private/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByTestId("private-login")).toBeVisible();
  const axe = await new AxeBuilder({ page }).include('[data-testid="private-page"]').analyze();
  expect(axe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
});

test("wrong password is refused", async ({ page }) => {
  await signIn(page, "guest", "not-the-password");
  await expect(page.getByRole("alert")).toContainText(/do not match/i);
  await expect(page.getByTestId("private-projects")).toHaveCount(0);
});

test("a signed-in user who was not invited sees nothing", async ({ page }) => {
  await signIn(page, "stranger");
  await expect(page.getByTestId("private-not-invited")).toBeVisible();
  await expect(page.getByTestId("private-projects")).toHaveCount(0);
});

test("an invited guest sees published projects but no admin tools", async ({ page }) => {
  await signIn(page, "guest");
  await expect(page.getByTestId("private-projects")).toContainText("[MOCK] Private project");
  await expect(page.getByTestId("private-tab-admin")).toHaveCount(0);
  await page.getByTestId("private-signout").click();
  await expect(page.getByTestId("private-login")).toBeVisible();
});

test("the owner can add a person and a project", async ({ page }) => {
  await signIn(page, "owner");
  await page.getByTestId("private-tab-admin").click();
  const people = page.getByTestId("private-people");
  await expect(people).toContainText("owner");
  const add = page.getByTestId("private-add-person");
  await add.locator('input[name="new-username"]').fill("client.one");
  await add.locator('input[name="new-note"]').fill("[MOCK] reviewer");
  await add.getByRole("button", { name: /create account/i }).click();
  await expect(page.getByTestId("private-created")).toContainText("client.one");
  await expect(people).toContainText("client.one");

  await page.getByTestId("private-new-project").click();
  const editor = page.getByTestId("private-editor");
  await editor.locator('input[name="slug"]').fill("mock-hall-two");
  await editor.locator('fieldset input[lang="en"]').first().fill("[MOCK] Hall two");
  await editor.locator('fieldset input[lang="fa"]').first().fill("[MOCK] سالن دو");
  await editor.getByRole("button", { name: /save and close/i }).click();
  await page.getByRole("tab", { name: "Projects" }).click();
  await expect(page.getByTestId("private-projects")).toContainText("[MOCK] Hall two");
});

test("Persian sign-in page is right-to-left", async ({ page }) => {
  await page.goto("/fa/private/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("private-login")).toContainText("نام کاربری");
});
