import { test, expect } from "@playwright/test";

test("placeholder page loads", async ({ page }) => {
  await page.goto("about:blank");
  await expect(page).toBeDefined();
});
