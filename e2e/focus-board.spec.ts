import { expect, test } from "@playwright/test";

test("creates, renames, timers, theme, deletes, and drags tasks", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Rename Queued column" }).click();
  const renameInput = page.locator('[data-testid="column-queued"] input.column-title-input');
  await renameInput.fill("Backlog");
  await renameInput.press("Enter");
  await expect(page.getByRole("button", { name: "Rename Backlog column" })).toBeVisible();

  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Prepare sprint demo");
  await page.getByRole("textbox", { name: "Task details" }).fill("Record the final product walkthrough");
  await page.getByRole("textbox", { name: "Assigned person" }).fill("Alex Morgan");
  await page.locator(".task-composer button[type='submit']").click();
  await expect(page.getByText("Prepare sprint demo")).toBeVisible();

  await page.getByRole("button", { name: "Start Prepare sprint demo" }).click();
  await expect(page.getByRole("button", { name: "Pause Prepare sprint demo" })).toBeVisible();
  await page.getByRole("button", { name: "Pause Prepare sprint demo" }).click();
  await page.getByRole("button", { name: "Reset Prepare sprint demo" }).click();

  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  const source = page.getByRole("button", { name: "Drag Refactor billing API" });
  const destination = page.getByTestId("column-completed");
  const sourceBox = await source.boundingBox();
  const destinationBox = await destination.boundingBox();
  if (sourceBox && destinationBox) {
    await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(destinationBox.x + destinationBox.width / 2, destinationBox.y + 100, { steps: 12 });
    await page.mouse.up();
  }
  await expect(destination.getByText("Refactor billing API")).toBeVisible();

  await page.getByRole("button", { name: "Delete Prepare sprint demo" }).click();
  await expect(page.getByText("Prepare sprint demo")).toHaveCount(0);
});
