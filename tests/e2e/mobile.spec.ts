import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test("iPhone layouts have no horizontal overflow and use the bottom tab bar", async ({ page }) => {
  await signUp(page, "Gale");
  for (const path of ["/", "/tasks", "/calendar", "/finance", "/calculator", "/self-care", "/companion", "/insights", "/settings"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${path} overflows horizontally`).toBeLessThanOrEqual(0);
  }
  const tabs = page.getByRole("navigation", { name: "Main navigation" }).last();
  await expect(tabs.getByRole("link", { name: "Calendar" })).toBeVisible();
  await tabs.getByRole("button", { name: "More" }).click();
  await expect(page.getByRole("link", { name: "AI Companion" })).toBeVisible();
});

test("event creation sheet works on a phone", async ({ page }) => {
  await signUp(page, "Harper");
  await page.goto("/calendar");
  await page.getByRole("button", { name: "New event" }).click();
  const d = page.getByRole("dialog");
  await d.getByRole("radio", { name: /Birthday/ }).click();
  await d.getByLabel("Title").fill("Grandma");
  await d.getByRole("button", { name: /Add event/ }).click();
  await page.goto("/calendar?view=agenda");
  await expect(page.getByText("Grandma").first()).toBeVisible();
});
