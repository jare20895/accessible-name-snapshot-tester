// A real React component rendered by Testing Library, snapshotted with this library.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { accessibleName, snapshotAccessibleTree } from "../src/index.js";

function SignInForm({ submitLabel = "Sign in" }: { submitLabel?: string }) {
  const [showHelp, setShowHelp] = useState(false);
  return (
    <main>
      <nav aria-label="Account">
        <ul>
          <li>
            <a href="/register">Create an account</a>
          </li>
        </ul>
      </nav>
      <h1>Sign in</h1>
      <form aria-labelledby="form-title">
        <h2 id="form-title">Your details</h2>
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" />
        <label>
          <input type="checkbox" /> Keep me signed in
        </label>
        <button type="button" aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)}>
          Trouble signing in?
        </button>
        {showHelp ? <p id="help">Reset your password from the email we send you.</p> : null}
        <img src="/logo.svg" alt="Example Shop" />
        <img src="/divider.svg" alt="" />
        <button type="submit">{submitLabel}</button>
        <button type="button" hidden>
          Debug
        </button>
      </form>
    </main>
  );
}

afterEach(() => cleanup());

describe("React component rendered with Testing Library", () => {
  it("snapshots the role-and-name tree", () => {
    const { container } = render(<SignInForm />);
    expect(snapshotAccessibleTree(container)).toBe(
      [
        "main",
        '  navigation "Account"',
        "    list",
        "      listitem",
        '        link "Create an account"',
        '  heading "Sign in"',
        '  form "Your details"',
        '    heading "Your details"',
        '    textbox "Email address"',
        '    checkbox "Keep me signed in"',
        '    button "Trouble signing in?"',
        '    img "Example Shop"',
        '    button "Sign in"',
      ].join("\n"),
    );
  });

  it("agrees with Testing Library's own accessible-name queries", () => {
    render(<SignInForm />);
    for (const [role, name] of [
      ["textbox", "Email address"],
      ["checkbox", "Keep me signed in"],
      ["button", "Sign in"],
      ["link", "Create an account"],
      ["navigation", "Account"],
      ["form", "Your details"],
    ] as const) {
      expect(accessibleName(screen.getByRole(role, { name }))).toBe(name);
    }
  });

  it("catches a renamed control between renders", () => {
    const { container, rerender } = render(<SignInForm />);
    const before = snapshotAccessibleTree(container);
    rerender(<SignInForm submitLabel="Continue" />);
    const after = snapshotAccessibleTree(container);
    expect(after).not.toBe(before);
    expect(after).toContain('button "Continue"');
    expect(after).not.toContain('button "Sign in"');
  });

  it("follows state changes after a user event", () => {
    const { container } = render(<SignInForm />);
    expect(snapshotAccessibleTree(container)).not.toContain("paragraph");
    fireEvent.click(screen.getByRole("button", { name: "Trouble signing in?" }));
    expect(screen.getByText(/Reset your password/)).toBeTruthy();
  });
});
