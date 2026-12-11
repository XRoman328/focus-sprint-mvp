import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./page";

const mocks = vi.hoisted(() => {
  const auth = {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  };
  return {
    auth,
    client: { auth },
    loadFocusBoard: vi.fn(),
    saveFocusBoard: vi.fn(),
  };
});

vi.mock("../lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => mocks.client,
}));

vi.mock("../lib/focus-board", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/focus-board")>();
  return {
    ...actual,
    loadFocusBoard: mocks.loadFocusBoard,
    saveFocusBoard: mocks.saveFocusBoard,
  };
});

const task = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Ship authentication flow",
  details: "Finish the sign-in flow.",
  assignee: "Maya Chen",
  avatarColor: "#6366F1",
  priority: "Critical" as const,
  durationMinutes: 25,
  remainingSeconds: 1500,
  completedPomodoros: 2,
  targetPomodoros: 4,
  running: false,
  timerStartedAt: null,
};

function loadedBoard() {
  return {
    board: { queued: [{ ...task }], active: [], completed: [] },
    columns: { queued: "Queued", active: "Active Sprint", completed: "Completed" },
  };
}

describe("Focus board", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: "user-1", email: "focus@example.com" } } },
      error: null,
    });
    mocks.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
    mocks.auth.signOut.mockResolvedValue({ error: null });
    mocks.auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    mocks.auth.signInWithPassword.mockResolvedValue({ error: null });
    mocks.loadFocusBoard.mockResolvedValue(loadedBoard());
    mocks.saveFocusBoard.mockResolvedValue(undefined);
  });

  it("renames a column", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(await screen.findByRole("button", { name: "Rename Queued column" }));
    const input = screen.getByRole("textbox", { name: "Rename Queued" });
    await user.clear(input);
    await user.type(input, "Backlog{Enter}");

    expect(screen.getByRole("button", { name: "Rename Backlog column" })).toBeInTheDocument();
  });

  it("adds and deletes a task and schedules the changes for persistence", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click((await screen.findAllByRole("button", { name: "Add task" }))[0]);
    await user.type(screen.getByRole("textbox", { name: "Task title" }), "Write release notes");
    await user.type(screen.getByRole("textbox", { name: "Task details" }), "Capture the final changelog");
    await user.type(screen.getByRole("textbox", { name: "Assigned person" }), "Sam Rivera");
    await user.click(screen.getByRole("button", { name: "Save task" }));

    expect(screen.getByText("Write release notes")).toBeInTheDocument();
    await waitFor(() => {
      expect(mocks.saveFocusBoard.mock.calls.some((call) =>
        call[2].queued.some((savedTask: { title: string }) => savedTask.title === "Write release notes"),
      )).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: "Delete Write release notes" }));
    expect(screen.queryByText("Write release notes")).not.toBeInTheDocument();
  });

  it("starts, pauses, and resets a task timer", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(await screen.findByRole("button", { name: "Start Ship authentication flow" }));
    expect(screen.getAllByRole("button", { name: "Pause Ship authentication flow" }).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole("button", { name: "Pause Ship authentication flow" })[0]);
    expect(screen.getByRole("button", { name: "Start Ship authentication flow" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset Ship authentication flow" }));
  });

  it("edits a task in the slide-over", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(await screen.findByRole("button", { name: "Edit Ship authentication flow" }));
    const title = screen.getByRole("textbox", { name: "Task title" });
    await user.clear(title);
    await user.type(title, "Launch secure authentication");
    await user.selectOptions(screen.getByRole("combobox", { name: "Priority" }), "Critical");
    await user.click(screen.getByRole("button", { name: "Save task" }));

    expect(screen.getByText("Launch secure authentication")).toBeInTheDocument();
  });

  it("creates an account through Supabase Auth", async () => {
    const user = userEvent.setup();
    mocks.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    render(<Home />);

    await user.click(await screen.findByRole("button", { name: "New here? Create an account" }));
    await user.type(screen.getByRole("textbox", { name: "Email" }), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "a-secure-password");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(mocks.auth.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email: "new@example.com",
      password: "a-secure-password",
    }));
    expect(await screen.findByRole("status")).toHaveTextContent("Check your email");
  });
});
