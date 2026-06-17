import { describe, expect, it } from "vitest";
import {
  clearAuthSession,
  getAuthSession,
  saveAuthSession,
} from "./auth.storage";
import { makeAuthSession } from "../../test/builders/auth.builders";

describe("auth.storage", () => {
  it("should save and retrieve a valid auth session", () => {
    const session = makeAuthSession();

    saveAuthSession(session);

    expect(getAuthSession()).toEqual(session);
  });

  it("should return null when there is no saved session", () => {
    expect(getAuthSession()).toBeNull();
  });

  it("should clear the saved auth session", () => {
    saveAuthSession(makeAuthSession());

    clearAuthSession();

    expect(getAuthSession()).toBeNull();
  });

  it("should remove an invalid saved session", () => {
    localStorage.setItem(
      "pixpro.auth.session",
      JSON.stringify({
        token: "",
        user: null,
      }),
    );

    expect(getAuthSession()).toBeNull();
    expect(localStorage.getItem("pixpro.auth.session")).toBeNull();
  });

  it("should remove corrupted JSON from storage", () => {
    localStorage.setItem("pixpro.auth.session", "{invalid-json");

    expect(getAuthSession()).toBeNull();
    expect(localStorage.getItem("pixpro.auth.session")).toBeNull();
  });
});