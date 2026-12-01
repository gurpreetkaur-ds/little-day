import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

/** Optional: set SHOTS_DIR to save screenshots of the new screens for a visual check. */
const shot = async (page: import("@playwright/test").Page, name: string) => {
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}.png`, fullPage: true });
};

test("settings: hourly task check-ins can be turned on and tuned", async ({ page }) => {
  await signUp(page, "Noor");
  await page.goto("/settings#notifications");
  await page.getByRole("switch", { name: "Hourly task check-ins" }).click();
  await expect(page.getByLabel("How often")).toBeVisible();
  await page.getByLabel("How often").selectOption("2");
  await page.getByRole("button", { name: /Unfinished from before/ }).click();
  await expect(page.getByRole("button", { name: /Unfinished from before/ })).toHaveAttribute("aria-pressed", "false");
  await page.waitForTimeout(500);
  await shot(page, "settings");
  await page.reload();
  await expect(page.getByLabel("How often")).toHaveValue("2");
  await expect(page.getByRole("button", { name: /Unfinished from before/ })).toHaveAttribute("aria-pressed", "false");
});

test("tasks: a reminder can repeat until done", async ({ page }) => {
  await signUp(page, "Rowan");
  await page.goto("/tasks");
  await page.getByRole("button", { name: /Add task/ }).first().click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Task", { exact: true }).fill("Drink water");
  await d.getByLabel("Due date").fill(new Date().toISOString().slice(0, 10));
  await d.getByRole("button", { name: /Notes, checklist/ }).click();
  await d.getByLabel("Keep reminding me").selectOption("60");
  await d.getByRole("button", { name: /Add sticker/ }).click();
  await page.getByRole("option", { name: "Insert Bubble tea sticker" }).click();
  await expect(d.getByLabel("Notes")).toHaveValue(/:boba:/);
  await d.getByRole("button", { name: "Add task" }).click();
  await expect(d).toBeHidden();
  // The UTC date above can be "tomorrow" locally, so look in the All view.
  await page.goto("/tasks?view=all");
  await expect(page.getByLabel(/Reminds every 1 h until done/).first()).toBeVisible();
  // Card contents live inside a button (flattened for screen readers), so check the drawn sticker.
  await expect(page.locator('svg[aria-label="Bubble tea"]').first()).toBeVisible();
  await shot(page, "tasks");
});

test("finance: income breakdown and monthly history", async ({ page }) => {
  await signUp(page, "Ines");
  await page.goto("/finance");
  await expect(page.getByRole("heading", { name: "Monthly history" })).toBeVisible();
  await page.getByRole("button", { name: "Income" }).first().click();
  const d = page.getByRole("dialog");
  await d.getByRole("textbox", { name: "Amount" }).fill("1500");
  await d.getByLabel("Title").fill("Paycheck");
  await d.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: /^Income in / })).toBeVisible();
  await expect(page.getByText("from 1 payment")).toBeVisible();
  await expect(page.getByRole("list", { name: "Income by month" }).getByText("$1,500.00").first()).toBeVisible();
  await shot(page, "finance");

  // Jump to last month, then back via the history list.
  const jump = page.getByLabel("Jump to month");
  const options = await jump.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  await jump.selectOption(options[1]);
  await expect(page).toHaveURL(new RegExp(`month=${options[1]}`));
  await page.getByRole("button", { name: /List this income/ }).first().click();
  await expect(page).toHaveURL(/type=income/);
  await expect(page.getByText("Paycheck")).toBeVisible();
});

test("self-care: memories with inline stickers", async ({ page }) => {
  await signUp(page, "Kai");
  await page.goto("/self-care");
  await page.getByRole("button", { name: "Write" }).click();
  await page.getByRole("menuitem", { name: "Memory" }).click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Entry").fill("Sunset picnic at the beach");
  await d.getByRole("button", { name: /Add sticker/ }).click();
  // The popover is portalled after the dialog, so its chips are the last match.
  await page.getByRole("button", { name: /Travel & places/ }).last().click();
  await page.getByRole("option", { name: "Insert Beach sticker" }).click();
  await expect(d.getByLabel("Entry")).toHaveValue("Sunset picnic at the beach :palm: ");
  await expect(d.getByLabel("Sticker preview").getByRole("img", { name: "Beach" })).toBeVisible();
  await d.getByRole("button", { name: "Save" }).click();
  await page.getByRole("tab", { name: "Memories" }).click();
  await expect(page.getByText("Sunset picnic at the beach")).toBeVisible();
  await expect(page.getByRole("img", { name: "Beach" }).first()).toBeVisible();
  await shot(page, "selfcare");
});
