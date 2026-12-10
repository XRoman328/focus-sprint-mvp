import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Focus board", () => {
  it("renames a fixed column inline", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(screen.getByRole("button", { name: "Rename Queued column" }));
    const input = screen.getByRole("textbox", { name: "Rename Queued" });
    await user.clear(input);
    await user.type(input, "Backlog{Enter}");

    expect(screen.getByRole("button", { name: "Rename Backlog column" })).toBeInTheDocument();
  });

  it("adds and deletes a task", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(screen.getAllByRole("button", { name: "Add task" }).at(-1)!);
    await user.type(screen.getByRole("textbox", { name: "Task title" }), "Write release notes");
    await user.type(screen.getByRole("textbox", { name: "Task details" }), "Capture the final changelog");
    await user.type(screen.getByRole("textbox", { name: "Assigned person" }), "Sam Rivera");
    const composer = screen.getByRole("textbox", { name: "Task title" }).closest("form");
    await user.click(within(composer as HTMLElement).getByRole("button", { name: "Add task" }));

    expect(screen.getByText("Write release notes")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete Write release notes" }));
    expect(screen.queryByText("Write release notes")).not.toBeInTheDocument();
  });

  it("starts, pauses, and resets a task timer", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(screen.getByRole("button", { name: "Start Ship authentication flow" }));
    expect(screen.getByRole("button", { name: "Pause Ship authentication flow" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pause Ship authentication flow" }));
    expect(screen.getByRole("button", { name: "Start Ship authentication flow" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset Ship authentication flow" }));
  });
});
