import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../../context/AuthContext";
import { authService } from "../../../services/auth/auth.service";
import { makeAuthSession } from "../../../test/builders/auth.builders";
import { renderWithRouter } from "../../../test/utils/renderWithRouter";
import Login from "./Login";

const navigateMock = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

function renderLogin() {
  return renderWithRouter(
    <AuthProvider>
      <Login />
    </AuthProvider>,
  );
}

function getEmailInput() {
  return screen.getByLabelText(/work email/i);
}

function getPasswordInput() {
  return screen.getByLabelText(/^password$/i);
}

describe("Login page", () => {
  beforeEach(() => {
    navigateMock.mockClear();
  });

  it("should show validation error when email and password are empty", async () => {
    const user = userEvent.setup();

    renderLogin();

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(
      screen.getByText("Enter your email and password to continue."),
    ).toBeInTheDocument();
  });

  it("should authenticate and navigate to home after successful login", async () => {
    const user = userEvent.setup();

    vi.spyOn(authService, "login").mockResolvedValueOnce(makeAuthSession());

    renderLogin();

    await user.type(getEmailInput(), "erica.teste@gmail.com");
    await user.type(getPasswordInput(), "123456");

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: "erica.teste@gmail.com",
        password: "123456",
      });
    });

    expect(navigateMock).toHaveBeenCalledWith("/", { replace: true });
  });

  it("should save session in localStorage after successful login", async () => {
    const user = userEvent.setup();

    const session = makeAuthSession();

    vi.spyOn(authService, "login").mockResolvedValueOnce(session);

    renderLogin();

    await user.type(getEmailInput(), "erica.teste@gmail.com");
    await user.type(getPasswordInput(), "123456");

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      expect(localStorage.getItem("pixpro.auth.session")).toBe(
        JSON.stringify(session),
      );
    });
  });

  it("should show error message when login fails", async () => {
    const user = userEvent.setup();

    vi.spyOn(authService, "login").mockRejectedValueOnce(
      new Error("Invalid credentials"),
    );

    renderLogin();

    await user.type(getEmailInput(), "wrong@email.com");
    await user.type(getPasswordInput(), "wrong-password");

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(
      await screen.findByText(
        "Something went wrong while signing in. Please try again.",
      ),
    ).toBeInTheDocument();
  });
});