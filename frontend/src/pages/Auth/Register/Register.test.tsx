import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authService } from "../../../services/auth/auth.service";
import {
  makeRegisterPayload,
  makeRegisterResponse,
} from "../../../test/builders/auth.builders";
import { renderWithRouter } from "../../../test/utils/renderWithRouter";
import Register from "./Register";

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

function renderRegister() {
  return renderWithRouter(<Register />);
}

function getNameInput() {
  return screen.getByLabelText(/full name/i);
}

function getEmailInput() {
  return screen.getByLabelText(/work email/i);
}

function getPasswordInput() {
  return screen.getByLabelText(/^password$/i);
}

describe("Register page", () => {
  beforeEach(() => {
    navigateMock.mockClear();
  });

  it("should show validation error when fields are empty", async () => {
    const user = userEvent.setup();

    renderRegister();

    await user.click(screen.getByRole("button", { name: /sign up now/i }));

    expect(
      screen.getByText(
        "Fill in your name, email, and password to create your account.",
      ),
    ).toBeInTheDocument();
  });

  it("should show validation error when password has less than 6 characters", async () => {
    const user = userEvent.setup();

    renderRegister();

    await user.type(getNameInput(), "Erica Teste");
    await user.type(getEmailInput(), "erica.teste@gmail.com");
    await user.type(getPasswordInput(), "123");

    await user.click(screen.getByRole("button", { name: /sign up now/i }));

    expect(
      screen.getByText("Password must have at least 6 characters."),
    ).toBeInTheDocument();
  });

  it("should register user and navigate to login page", async () => {
    const user = userEvent.setup();

    const payload = makeRegisterPayload();

    vi.spyOn(authService, "register").mockResolvedValueOnce(
      makeRegisterResponse(),
    );

    renderRegister();

    await user.type(getNameInput(), payload.name);
    await user.type(getEmailInput(), payload.email);
    await user.type(getPasswordInput(), payload.password);

    await user.click(screen.getByRole("button", { name: /sign up now/i }));

    await waitFor(() => {
      expect(authService.register).toHaveBeenCalledWith(payload);
    });

    expect(navigateMock).toHaveBeenCalledWith("/login", {
      replace: true,
      state: {
        redirectTo: "/",
        registeredEmail: "erica.teste@gmail.com",
      },
    });
  });

  it("should show error message when register fails", async () => {
    const user = userEvent.setup();

    const payload = makeRegisterPayload();

    vi.spyOn(authService, "register").mockRejectedValueOnce(
      new Error("Email already registered"),
    );

    renderRegister();

    await user.type(getNameInput(), payload.name);
    await user.type(getEmailInput(), payload.email);
    await user.type(getPasswordInput(), payload.password);

    await user.click(screen.getByRole("button", { name: /sign up now/i }));

    expect(
      await screen.findByText(
        "Something went wrong while creating your account. Please try again.",
      ),
    ).toBeInTheDocument();
  });
});