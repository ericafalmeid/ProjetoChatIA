import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PasswordInput } from "./PasswordInput";

function renderPasswordInput() {
  const onChange = vi.fn();

  render(
    <PasswordInput
      label="Password"
      name="password"
      placeholder="••••••••"
      autoComplete="current-password"
      value=""
      onChange={onChange}
    />,
  );

  return {
    onChange,
  };
}

function getPasswordInput() {
  return screen.getByLabelText(/^password$/i);
}

describe("PasswordInput", () => {
  it("should render password input as hidden by default", () => {
    renderPasswordInput();

    expect(getPasswordInput()).toHaveAttribute("type", "password");
  });

  it("should call onChange when user types", async () => {
    const user = userEvent.setup();

    const { onChange } = renderPasswordInput();

    await user.type(getPasswordInput(), "123456");

    expect(onChange).toHaveBeenCalled();
  });

  it("should show password when toggle button is clicked", async () => {
    const user = userEvent.setup();

    renderPasswordInput();

    await user.click(screen.getByRole("button", { name: /show password/i }));

    expect(getPasswordInput()).toHaveAttribute("type", "text");
  });

  it("should hide password after clicking toggle twice", async () => {
    const user = userEvent.setup();

    renderPasswordInput();

    await user.click(screen.getByRole("button", { name: /show password/i }));

    expect(getPasswordInput()).toHaveAttribute("type", "text");

    const hideButton =
      screen.queryByRole("button", { name: /hide password/i }) ??
      screen.getByRole("button", { name: /show password/i });

    await user.click(hideButton);

    expect(getPasswordInput()).toHaveAttribute("type", "password");
  });
});