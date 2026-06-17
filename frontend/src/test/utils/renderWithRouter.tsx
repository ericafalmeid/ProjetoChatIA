import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactElement } from "react";

type RenderWithRouterOptions = {
  initialEntries?: string[];
};

export function renderWithRouter(
  component: ReactElement,
  options: RenderWithRouterOptions = {},
) {
  const { initialEntries = ["/"] } = options;

  return render(
    <MemoryRouter initialEntries={initialEntries}>{component}</MemoryRouter>,
  );
}