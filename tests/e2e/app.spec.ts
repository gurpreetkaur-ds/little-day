import { expect, test } from "@playwright/test";
import { signIn, signUp } from "./helpers";

test("unauthenticated visitors are sent to sign-in", async ({ page }) => {
  await page.goto("/finance");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Ffinance/);
});

test("tasks with stickers persist across reloads and sign-ins; completion works", async ({ page }) => {
  const creds = await signUp(page, "Avery");
  await page.goto("/tasks");
  await page.getByRole("button", { name: "Add task" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task", { exact: true }).fill("Write thank-you card");
  await dialog.getByRole("button", { name: "Add Star sticker" }).click();
  await expect(dialog.getByLabel("Stickers on this card")).toBeVisible();
  await dialog.getByRole("button", { name: "Add task" }).click();
  // The editor's live preview repeats the title until the dialog closes.
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Write thank-you card")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Write thank-you card")).toBeVisible();

  // new browser session (sign out → sign in) still shows the task
  await page.context().clearCookies();
  await signIn(page, creds.email, creds.password);
  await page.goto("/tasks");
  const card = page.getByText("Write thank-you card");
  await expect(card).toBeVisible();
  await page.getByRole("checkbox", { name: "Complete “Write thank-you card”" }).click();
  await expect(page.getByText(/Nice|Lovely|You did|Small step|Ticked/)).toBeVisible();
  await page.goto("/tasks?view=completed");
  await expect(page.getByText("Write thank-you card")).toBeVisible();
});

test("one user cannot see another user's data", async ({ browser }) => {
  const a = await browser.newContext();
  const pa = await a.newPage();
  await signUp(pa, "Alex");
  await pa.goto("/tasks");
  await pa.getByRole("button", { name: "Add task" }).first().click();
  await pa.getByRole("dialog").getByLabel("Task", { exact: true }).fill("Alex private plan");
  await pa.getByRole("dialog").getByRole("button", { name: "Add task" }).click();
  await expect(pa.getByRole("dialog")).toBeHidden();
  await expect(pa.getByText("Alex private plan")).toBeVisible();

  const b = await browser.newContext();
  const pb = await b.newPage();
  await signUp(pb, "Blair");
  for (const path of ["/tasks?view=all", "/tasks?view=today&q=Alex", "/calendar?view=agenda"]) {
    await pb.goto(path);
    await expect(pb.getByText("Alex private plan")).toHaveCount(0);
  }
  const exported = await pb.request.get("/api/export");
  expect(exported.ok()).toBeTruthy();
  expect(await exported.text()).not.toContain("Alex private plan");

  // AI endpoint rejects cross-site requests
  const forged = await pb.request.post("/api/ai/sentiment", { data: { text: "hello there" }, headers: { Origin: "https://evil.example" } });
  expect(forged.status()).toBe(403);
  await a.close();
  await b.close();
});

test("calculator respects precedence and rejects invalid input safely", async ({ page }) => {
  await signUp(page, "Casey");
  await page.goto("/calculator");
  const calc = page.getByLabel("Calculator");
  for (const k of ["2", "Plus", "3", "Multiply", "4"]) await calc.getByRole("button", { name: k, exact: true }).click();
  await calc.getByRole("button", { name: "Equals" }).click();
  await expect(calc.locator("output")).toHaveText("14");
  await calc.getByRole("button", { name: "Clear" }).click();
  for (const k of ["9", "Divide", "0"]) await calc.getByRole("button", { name: k, exact: true }).click();
  await calc.getByRole("button", { name: "Equals" }).click();
  await expect(calc.locator("output")).toContainText("divide by zero");
});

test("finance: add expense, totals update, CSV export contains it", async ({ page }) => {
  await signUp(page, "Devon");
  await page.goto("/finance");
  await page.getByRole("button", { name: "Expense" }).first().click();
  const d = page.getByRole("dialog");
  await d.getByRole("textbox", { name: "Amount" }).fill("12.30 + 0.20");
  await d.getByLabel("Title").fill("Bubble tea");
  await d.getByLabel("Title").click(); // blur amount → calculates 12.50
  await expect(d.getByRole("textbox", { name: "Amount" })).toHaveValue("12.5");
  await d.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Bubble tea")).toBeVisible();
  await expect(page.getByText("$12.50").first()).toBeVisible();
  const csv = await page.request.get("/api/finance/export");
  expect(await csv.text()).toContain("Bubble tea,-12.50,USD");
});

test("companion is opt-in and falls back gracefully without an AI key", async ({ page }) => {
  await signUp(page, "Emery");
  await page.goto("/companion");
  await page.getByRole("button", { name: "Turn on the companion" }).click();
  await page.getByLabel("Your check-in").fill("I have so much to do today and I don't know where to start.");
  await page.getByRole("button", { name: "Check in" }).click();
  // The new check-in also shows up in the history list, so match the result card.
  await expect(page.getByRole("paragraph").filter({ hasText: "Stressed or overwhelmed" })).toBeVisible();
  await expect(page.getByText(/less than five minutes/)).toBeVisible();
  await expect(page.getByText("Built-in analyzer")).toBeVisible();
});

test("quote changes when a new app session starts", async ({ page, context }) => {
  await signUp(page, "Frankie");
  const first = await page.locator("figure blockquote").first().textContent();
  await page.reload();
  await expect(page.locator("figure blockquote").first()).toHaveText(first!); // same session → same quote
  const second = await context.newPage(); // new tab = new session (sessionStorage is per tab)
  await second.goto("/");
  const next = await second.locator("figure blockquote").first().textContent();
  expect(next).not.toBe(first);
});

test("PWA manifest and service worker are served", async ({ request }) => {
  const m = await request.get("/manifest.webmanifest");
  expect(m.ok()).toBeTruthy();
  const json = await m.json();
  expect(json.display).toBe("standalone");
  expect((await request.get("/icons/192")).headers()["content-type"]).toContain("image/png");
  expect((await request.get("/sw.js")).ok()).toBeTruthy();
});
