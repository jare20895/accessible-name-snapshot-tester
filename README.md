# accessible-name-snapshot-tester

`accessible-name-snapshot-tester` writes a text snapshot of the roles and accessible names in a rendered component, and lets your tests fail when they change. A renamed button, a lost label, or a heading that becomes a paragraph shows up as a changed line in the snapshot, in the same review as the code change.

## Safe Public Boundary

Runs inside your test process on a DOM you give it. It makes no network requests and stores nothing except the snapshot files your test runner writes.

## Install

The package is not published to a registry yet. Build it and install the tarball into your project:

```bash
npm install
npm run build
npm pack                                          # writes accessible-name-snapshot-tester-0.1.0.tgz
npm install ./accessible-name-snapshot-tester-0.1.0.tgz   # in the other project
```

Requires Node.js 20 or later. For tests, use a jsdom environment (for example Vitest with `environment: "jsdom"`).

## Use it in a test

```ts
import { render } from "@testing-library/react";
import { snapshotAccessibleTree } from "accessible-name-snapshot-tester";
import { LoginForm } from "./LoginForm";

it("keeps the accessible names of the login form", () => {
  const { container } = render(<LoginForm />);
  expect(snapshotAccessibleTree(container)).toMatchSnapshot();
});
```

The first run writes the snapshot file; later runs compare against it. Review snapshot diffs like any other code change.

`tests/react.test.tsx` is a worked example: a real React sign-in form rendered with `@testing-library/react`, its exact tree, a cross-check against Testing Library's `getByRole(role, { name })`, and a rerender with a renamed button that changes the snapshot. For TSX test files in Vitest, set `esbuild: { jsx: "automatic" }` (see `vitest.config.ts`).

Other exports: `accessibleName(element)` returns one element's name, `roleOf(element)` its role, and `accessibilityTree(root)` the tree as objects for your own assertions.

## Output

One line per element that has a role, indented by depth, with the name in quotes when there is one:

```text
navigation "Account"
  list
    listitem
      link "Help"
main
  heading "Sign in"
  textbox "Email address"
```

Hidden elements (the `hidden` attribute or `aria-hidden="true"`) and their children are left out. Elements with no role, and `generic`, `none`, and `presentation` roles, are not listed, but their children are kept at the same depth.

## How names are computed

In this order: `aria-labelledby` (each referenced element contributes its own name, or its text), `aria-label`, `alt` for images, the value of submit and button inputs, a `label` (by `for=`, or wrapping the control, without the control's own text), the text content of buttons, links, headings, and checkboxes, and finally `title`.

## Limits

- This is a simplified subset of the accessible name specification (accname). It is good enough to catch changes. It is not a conformance tool, and it does not know every role's naming rules.
- Input types with no ARIA role (such as `type="password"`) are not listed.
- Styles are not read. An element hidden with CSS `display: none` is not excluded unless it also has `hidden` or `aria-hidden`.
- Only the roles in the implicit table and explicit `role` attributes are known. Other elements are not listed. `form` and `section` get the `form` and `region` roles only when they have `aria-label`, `aria-labelledby`, or `title`, as HTML-AAM specifies.

## Demo

From the project folder, after `npm run build`:

```bash
node examples/snapshot.mjs      # prints examples/expected-tree.txt for examples/login.html
```

## Non-goals

- Deciding whether a name is good for a user. That needs a person with assistive technology.
- Checking the page in a real browser.

## Development

```bash
npm install
npm test
npm run lint
npm run build
```

See [validation.md](validation.md) for the executed evidence, [issues.md](issues.md) for known defects, and [backlog.md](backlog.md) for planned work.
