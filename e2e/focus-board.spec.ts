import { expect, test } from "@playwright/test";

test("creates, edits, renames, timers, theme, deletes, and drags tasks", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");

  await page.getByRole("button", { name: "Rename Queued column" }).click();
  const renameInput = page.locator('[data-testid="column-queued"] input.column-title-input');
  await renameInput.fill("Backlog");
  await renameInput.press("Enter");
  await expect(page.getByRole("button", { name: "Rename Backlog column" })).toBeVisible();

  await page.getByRole("button", { name: "Add task" }).first().click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Prepare sprint demo", { force: true });
  await page.getByRole("textbox", { name: "Task details" }).fill("Record the final product walkthrough", { force: true });
  await page.getByRole("textbox", { name: "Assigned person" }).fill("Alex Morgan", { force: true });
  await page.getByRole("button", { name: "Save task" }).click({ force: true });
  await expect(page.getByText("Prepare sprint demo")).toBeVisible();

  await page.getByRole("button", { name: "Edit Prepare sprint demo" }).click();
  await page.getByRole("textbox", { name: "Task title" }).fill("Prepare launch demo");
  await page.getByRole("combobox", { name: "Priority" }).selectOption("Critical");
  await page.getByRole("button", { name: "Save task" }).click({ force: true });
  await expect(page.getByText("Prepare launch demo")).toBeVisible();

  await page.getByRole("button", { name: "Start Prepare launch demo" }).click({ force: true });
  await expect(page.getByRole("button", { name: "Pause Prepare launch demo" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Pause Prepare launch demo" }).first().click({ force: true });
  await page.getByRole("button", { name: "Reset Prepare launch demo" }).click({ force: true });

  await page.getByRole("button", { name: "Switch to light mode" }).click({ force: true });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  const source = page.getByRole("button", { name: "Drag Refactor billing API" });
  const destination = page.getByTestId("column-completed");
  await destination.scrollIntoViewIfNeeded();
  const sourceBox = await source.boundingBox();
  const destinationBox = await destination.boundingBox();
  if (sourceBox && destinationBox) {
    await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(destinationBox.x + destinationBox.width / 2, destinationBox.y + 120, { steps: 20 });
    await page.mouse.up();
  }
  await expect(destination.getByText("Refactor billing API")).toBeVisible();

  await page.getByRole("button", { name: "Delete Prepare launch demo" }).click({ force: true });
  await expect(page.getByText("Prepare launch demo")).toHaveCount(0);
});
