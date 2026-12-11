import { expect, test } from "@playwright/test";

test("signs in and syncs board interactions", async ({ page }) => {
  test.setTimeout(120_000);

  const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const taskRows = [
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      user_id: userId,
      title: "Refactor billing API",
      details: "Extract invoice logic into isolated services.",
      assignee: "Noah Kim",
      avatar_color: "#10B981",
      priority: "High",
      duration_minutes: 25,
      remaining_seconds: 1500,
      completed_pomodoros: 3,
      target_pomodoros: 5,
      is_running: false,
      timer_started_at: null,
      column_id: "active",
      position: 0,
    },
  ];
  const columnRows = [
    { user_id: userId, column_id: "queued", title: "Queued" },
    { user_id: userId, column_id: "active", title: "Active Sprint" },
    { user_id: userId, column_id: "completed", title: "Completed" },
  ];
  const responseHeaders = {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": "*",
  };
  const authUser = {
    id: userId,
    aud: "authenticated",
    role: "authenticated",
    email: "focus@example.com",
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    identities: [],
    created_at: "2026-01-01T00:00:00.000Z",
  };

  await page.route("**/auth/v1/**", async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: responseHeaders });
      return;
    }

    if (new URL(request.url()).pathname.endsWith("/token")) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        json: {
          access_token: "mock-access-token",
          token_type: "bearer",
          expires_in: 3600,
          refresh_token: "mock-refresh-token",
          user: authUser,
        },
      });
      return;
    }

    await route.fulfill({ status: 200, headers: responseHeaders, json: authUser });
  });

  await page.route("**/rest/v1/tasks**", async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: responseHeaders });
      return;
    }

    if (request.method() === "GET") {
      await route.fulfill({ status: 200, headers: responseHeaders, json: taskRows });
      return;
    }
    if (request.method() === "POST") {
      const body = request.postDataJSON() as typeof taskRows | typeof taskRows[number];
      for (const row of Array.isArray(body) ? body : [body]) {
        const index = taskRows.findIndex((task) => task.id === row.id);
        if (index === -1) taskRows.push(row);
        else taskRows[index] = row;
      }
      await route.fulfill({ status: 201, headers: responseHeaders, json: [] });
      return;
    }
    if (request.method() === "DELETE") {
      const filter = new URL(request.url()).searchParams.get("id") ?? "";
      const excludedIds = filter.match(/not\.in\.\((.*)\)/)?.[1]?.split(",") ?? [];
      for (let index = taskRows.length - 1; index >= 0; index -= 1) {
        if (!excludedIds.includes(taskRows[index].id)) taskRows.splice(index, 1);
      }
    }
    await route.fulfill({ status: 204, headers: responseHeaders });
  });

  await page.route("**/rest/v1/board_columns**", async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: responseHeaders });
      return;
    }
    if (request.method() === "GET") {
      await route.fulfill({ status: 200, headers: responseHeaders, json: columnRows });
      return;
    }
    if (request.method() === "POST") {
      const rows = request.postDataJSON() as typeof columnRows;
      for (const row of rows) {
        const column = columnRows.find((candidate) => candidate.column_id === row.column_id);
        if (column) column.title = row.title;
      }
    }
    await route.fulfill({ status: 201, headers: responseHeaders, json: [] });
  });

  await page.goto("/");
  await page.getByLabel("Email").fill("focus@example.com");
  await page.getByLabel("Password").fill("a-secure-password");
  await page.getByRole("button", { name: "Sign in" }).click();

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
