import { test, expect } from "@playwright/test";
import { seal } from "../src/lib/vault";

// A throwaway vault, made for this test and served by route interception; no vault is committed for tests.
test("private access: wrong password is refused, the right one opens the client project, sign-out locks it", async ({ page }) => {
  const { vault, files } = await seal({
    projects: {
      "modular-data-centre": {
        en: { facts: [["Client", "Test client"]], paragraphs: ["Sealed test paragraph."] },
        fa: { facts: [["کارفرما", "کارفرمای آزمایشی"]], paragraphs: ["متن آزمایشی."] },
        images: [],
      },
    },
    files: {},
    users: [{ username: "reviewer", password: "a long test password" }],
    iterations: 2000,
  });
  await page.route("**/private/vault.json", (r) => r.fulfill({ json: vault }));
  await page.route("**/private/a/*.bin", (r) => {
    const name = new URL(r.request().url()).pathname.replace(/^\/private\//, "");
    const body = files[name];
    return body ? r.fulfill({ body: Buffer.from(body), contentType: "application/octet-stream" }) : r.fulfill({ status: 404 });
  });

  await page.goto("/work/modular-data-centre/");
  await expect(page.getByText("Sealed test paragraph.")).toHaveCount(0);
  const open = page.getByTestId("private-open");
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Private access" });
  await expect(dialog).toBeVisible();
  await dialog.getByPlaceholder("Username").fill("Reviewer");
  await dialog.getByPlaceholder("Password").fill("not the password");
  await dialog.getByRole("button", { name: "Sign in" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("The username or password is not right.");
  await dialog.getByPlaceholder("Password").fill("a long test password");
  await dialog.getByRole("button", { name: "Sign in" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("project-private")).toContainText("Sealed test paragraph.");
  await expect(page.getByTestId("project-private")).toContainText("Test client");

  // Stays open on reload in the same tab, then signs out.
  await page.reload();
  await expect(page.getByTestId("project-private")).toBeVisible();
  await page.getByTestId("project-private").getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByTestId("private-open")).toBeVisible();
});

test("without a vault the client project keeps its plain withheld note", async ({ page }) => {
  await page.route("**/private/vault.json", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/work/modular-data-centre/");
  await expect(page.getByTestId("project-redacted")).toBeVisible();
  await expect(page.getByTestId("private-open")).toHaveCount(0);
});
