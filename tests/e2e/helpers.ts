import { expect, type Page } from "@playwright/test";

/** Each simulated user gets its own client IP so per-IP auth rate limits behave like real traffic. */
async function asDistinctClient(page: Page) {
  const ip = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": ip });
}

export async function signUp(page: Page, name = "Tester") {
  await asDistinctClient(page);
  const email = `${name.toLowerCase()}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
  const password = "e2e-password-1234";
  await page.goto("/sign-up");
  await page.fill("#name", name);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(`Good \\w+, ${name}`) })).toBeVisible({ timeout: 20_000 });
  return { email, password };
}

export async function signIn(page: Page, email: string, password: string) {
  await asDistinctClient(page);
  await page.goto("/sign-in");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: /Good \w+/ })).toBeVisible({ timeout: 20_000 });
}
