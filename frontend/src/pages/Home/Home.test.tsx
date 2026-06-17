import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../context/AuthContext";
import { makeAuthSession } from "../../test/builders/auth.builders";
import { renderWithRouter } from "../../test/utils/renderWithRouter";
import {
  clearAuthSession,
  saveAuthSession,
} from "../../services/auth/auth.storage";
import Home from "./Home";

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

function renderHome() {
  return renderWithRouter(
    <AuthProvider>
      <Home />
    </AuthProvider>,
  );
}

function getGetStartedButton() {
  return screen.getByRole("button", { name: /get started/i });
}

function getLearnMoreButton() {
  return screen.getByRole("button", { name: /learn more/i });
}

function getTryForFreeButton() {
  return screen.getByRole("button", { name: /try for free/i });
}

function getTalkToExpertButton() {
  return screen.getByRole("button", { name: /talk to an expert/i });
}

function getConfigureAlertsButton() {
  return screen.getByRole("button", { name: /configure alerts/i });
}

describe("Home page", () => {
  beforeEach(() => {
    navigateMock.mockClear();
    clearAuthSession();
  });

  it("should render the main landing page content", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        name: /transform your images with the power of ai/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText(/boost your productivity/i)).toBeInTheDocument();

    expect(screen.getByText(/mass upload/i)).toBeInTheDocument();
    expect(screen.getByText(/automated processing/i)).toBeInTheDocument();
    expect(screen.getByText(/real-time feedback/i)).toBeInTheDocument();
    expect(screen.getByText(/secure download/i)).toBeInTheDocument();

    expect(screen.getByText(/infrastructure/i)).toBeInTheDocument();
    expect(screen.getByText(/enterprise scalability/i)).toBeInTheDocument();

    expect(
      screen.getByText(/ready to elevate your visual production/i),
    ).toBeInTheDocument();
  });

  it("should render home images with accessible alt text", () => {
    renderHome();

    expect(
      screen.getByAltText(/pixpro ai dashboard/i),
    ).toBeInTheDocument();

    expect(
      screen.getByAltText(/server infrastructure/i),
    ).toBeInTheDocument();
  });

  it("should redirect unauthenticated user to login when clicking Get Started", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.click(getGetStartedButton());

    expect(navigateMock).toHaveBeenCalledWith("/login", {
      state: {
        redirectTo: "/project",
      },
    });
  });

  it("should redirect unauthenticated user to login when clicking Learn More", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.click(getLearnMoreButton());

    expect(navigateMock).toHaveBeenCalledWith("/login", {
      state: {
        redirectTo: "/project",
      },
    });
  });

  it("should redirect unauthenticated user to login when clicking Configure Alerts", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.click(getConfigureAlertsButton());

    expect(navigateMock).toHaveBeenCalledWith("/login", {
      state: {
        redirectTo: "/project",
      },
    });
  });

  it("should redirect unauthenticated user to login when clicking Try for Free", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.click(getTryForFreeButton());

    expect(navigateMock).toHaveBeenCalledWith("/login", {
      state: {
        redirectTo: "/project",
      },
    });
  });

  it("should redirect unauthenticated user to login when clicking Talk to an Expert", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.click(getTalkToExpertButton());

    expect(navigateMock).toHaveBeenCalledWith("/login", {
      state: {
        redirectTo: "/project",
      },
    });
  });

  it("should redirect authenticated user to project when clicking Get Started", async () => {
    const user = userEvent.setup();

    saveAuthSession(makeAuthSession());

    renderHome();

    await user.click(getGetStartedButton());

    expect(navigateMock).toHaveBeenCalledWith("/project");
  });

  it("should redirect authenticated user to project when clicking Learn More", async () => {
    const user = userEvent.setup();

    saveAuthSession(makeAuthSession());

    renderHome();

    await user.click(getLearnMoreButton());

    expect(navigateMock).toHaveBeenCalledWith("/project");
  });

  it("should redirect authenticated user to project when clicking Configure Alerts", async () => {
    const user = userEvent.setup();

    saveAuthSession(makeAuthSession());

    renderHome();

    await user.click(getConfigureAlertsButton());

    expect(navigateMock).toHaveBeenCalledWith("/project");
  });

  it("should redirect authenticated user to project when clicking Try for Free", async () => {
    const user = userEvent.setup();

    saveAuthSession(makeAuthSession());

    renderHome();

    await user.click(getTryForFreeButton());

    expect(navigateMock).toHaveBeenCalledWith("/project");
  });

  it("should redirect authenticated user to project when clicking Talk to an Expert", async () => {
    const user = userEvent.setup();

    saveAuthSession(makeAuthSession());

    renderHome();

    await user.click(getTalkToExpertButton());

    expect(navigateMock).toHaveBeenCalledWith("/project");
  });
});