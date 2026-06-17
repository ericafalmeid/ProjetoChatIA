import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthLayout } from "./AuthLayout";

function renderAuthLayout(variant: "login" | "register") {
  return render(
    <MemoryRouter>
      <AuthLayout variant={variant}>
        <p>Auth content</p>
      </AuthLayout>
    </MemoryRouter>,
  );
}

describe("AuthLayout", () => {
  it("should render login layout content", () => {
    renderAuthLayout("login");

    expect(screen.getByText("Auth content")).toBeInTheDocument();
    expect(screen.getByText("Welcome Back")).toBeInTheDocument();
    expect(screen.getByText("Enterprise Grade Security")).toBeInTheDocument();
  });

  it("should render register layout content", () => {
    renderAuthLayout("register");

    expect(screen.getByText("Auth content")).toBeInTheDocument();
    expect(screen.getByText("Welcome to PixPro")).toBeInTheDocument();
    expect(screen.getByText("Smart Visual Intelligence")).toBeInTheDocument();
  });
});