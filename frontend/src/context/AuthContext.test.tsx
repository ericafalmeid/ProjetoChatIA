import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AuthProvider, useAuth } from "./AuthContext";
import { makeAuthSession } from "../test/builders/auth.builders";

function AuthConsumer() {
  const { user, token, isAuthenticated, authenticate, logout } = useAuth();

  return (
    <div>
      <p data-testid="status">
        {isAuthenticated ? "authenticated" : "anonymous"}
      </p>

      <p data-testid="user-name">{user?.name ?? "No user"}</p>
      <p data-testid="token">{token ?? "No token"}</p>

      <button type="button" onClick={() => authenticate(makeAuthSession())}>
        Authenticate
      </button>

      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  );
}

describe("AuthContext", () => {
  it("should start as anonymous when there is no saved session", () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId("status")).toHaveTextContent("anonymous");
    expect(screen.getByTestId("user-name")).toHaveTextContent("No user");
    expect(screen.getByTestId("token")).toHaveTextContent("No token");
  });

  it("should authenticate user and save session", async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await user.click(screen.getByRole("button", { name: /authenticate/i }));

    expect(screen.getByTestId("status")).toHaveTextContent("authenticated");
    expect(screen.getByTestId("user-name")).toHaveTextContent("Erica Teste");
    expect(screen.getByTestId("token")).toHaveTextContent("valid-token");

    expect(localStorage.getItem("pixpro.auth.session")).not.toBeNull();
  });

  it("should logout user and clear session", async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await user.click(screen.getByRole("button", { name: /authenticate/i }));

    expect(screen.getByTestId("status")).toHaveTextContent("authenticated");

    await user.click(screen.getByRole("button", { name: /logout/i }));

    expect(screen.getByTestId("status")).toHaveTextContent("anonymous");
    expect(localStorage.getItem("pixpro.auth.session")).toBeNull();
  });

  it("should throw error when useAuth is used outside AuthProvider", () => {
    const originalConsoleError = console.error;
    console.error = () => undefined;

    expect(() => render(<AuthConsumer />)).toThrow(
      "useAuth must be used inside AuthProvider.",
    );

    console.error = originalConsoleError;
  });
});