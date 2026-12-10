import { render, screen } from "@testing-library/react";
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

    await user.click(screen.getAllByRole("button", { name: "Add task" })[0]);
    await user.type(screen.getByRole("textbox", { name: "Task title" }), "Write release notes");
    await user.type(screen.getByRole("textbox", { name: "Task details" }), "Capture the final changelog");
    await user.type(screen.getByRole("textbox", { name: "Assigned person" }), "Sam Rivera");
    await user.click(screen.getByRole("button", { name: "Save task" }));

    expect(screen.getByText("Write release notes")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete Write release notes" }));
    expect(screen.queryByText("Write release notes")).not.toBeInTheDocument();
  });

  it("starts, pauses, and resets a task timer", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(screen.getByRole("button", { name: "Start Ship authentication flow" }));
    expect(screen.getAllByRole("button", { name: "Pause Ship authentication flow" }).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole("button", { name: "Pause Ship authentication flow" })[0]);
    expect(screen.getByRole("button", { name: "Start Ship authentication flow" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset Ship authentication flow" }));
  });

  it("edits a task in the slide-over", async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.click(screen.getByRole("button", { name: "Edit Ship authentication flow" }));
    const title = screen.getByRole("textbox", { name: "Task title" });
    await user.clear(title);
    await user.type(title, "Launch secure authentication");
    await user.selectOptions(screen.getByRole("combobox", { name: "Priority" }), "Critical");
    await user.click(screen.getByRole("button", { name: "Save task" }));

    expect(screen.getByText("Launch secure authentication")).toBeInTheDocument();
  });
});
