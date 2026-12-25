# Validation

Run from the project folder on Linux with Node.js 24.13.0 and npm 11.6.2, after `npm install` from the registry.

## Commands Run

```bash
npm test                          # vitest run, jsdom environment
npm run lint                      # tsc --noEmit
npm run build                     # tsc -p tsconfig.json
node examples/snapshot.mjs        # static login page; output saved to examples/expected-tree.txt
npm pack                          # tarball; installed into an empty project and run with jsdom
```

## Output Produced

- `npm test`: `Tests 13 passed (13)`.
  - Role mapping: an explicit role over the implicit one; the implicit roles for link, checkbox, email textbox, combobox, and heading.
  - Names: a button from text (whitespace collapsed); a `label for=` association; a wrapping label without the input's own text; `aria-labelledby` over `aria-label`, joining two ids; `alt`, and `alt=""` as presentational; a submit button's value; `title` as the last fallback.
  - Tree and snapshot: a nav, list, and link, with a button in a generic div at the same depth; hidden elements and their subtrees left out; a changed button name changing the snapshot; a heading and a checkbox in the snapshot.
- `npm run lint` and `npm run build`: clean.
- `node examples/snapshot.mjs`: prints `examples/expected-tree.txt`.
- Packed install: `npm pack` made the tarball; it installed into an empty project with jsdom 25. `snapshotAccessibleTree` ran on `<main><button>Go</button><input type="checkbox"> Gift</main>` and printed `button "Go"` then `checkbox`. The checkbox has no name, which is correct: the text beside an unwrapped checkbox is not a label.

## Bugs found and fixed during validation

- **An `aria-labelledby` target with no name of its own was dropped.** The test that joins two ids (`First` and `Second`, in plain spans) returned the button's `aria-label` instead. The referenced element's name was empty, because a span's name does not come from its content in the general path. accname uses the text of a referenced element whatever its role, so the code now falls back to its text content.
- **`CSS.escape` may not exist in jsdom.** The label lookup now escapes quotes and backslashes in the id itself.

## Why the output is correct

The snapshot of `examples/login.html`, checked line by line against the page:

- The nav is named "Account" by `aria-label`, and its list and link follow it at the right depths.
- The heading "Sign in" is level 1, and the email textbox is named by `label for="email"`.
- The checkbox is named "Keep me signed in": its wrapping label gives the text, and the input is excluded.
- The logo is `img "Example Shop"`. The divider with `alt=""` is presentational and not listed.
- The submit button is named by its value, "Sign in". The hidden button is left out.
- The password input is not listed because ARIA maps no role to `type="password"`. This is a limit (see issues.md), not a bug.

## Not Verified

- Pages where names come from CSS-generated content.
- Conformance with the full accname specification.

## Update 2026-11-24: a real React component with Testing Library

Node.js 22.23.5, Vitest 2.1.9, jsdom 25, React 18.3.1, react-dom 18.3.1, `@testing-library/react` 16.3.0 (new dev dependencies, pinned in `package-lock.json`).

```bash
npm ci
npm test
npm run lint
npm run build && node examples/snapshot.mjs | diff - examples/expected-tree.txt
```

Output:

```
 ✓ tests/accessible.test.ts (14 tests)
 ✓ tests/react.test.tsx (4 tests)
      Tests  18 passed (18)
```

`npm run lint` printed no errors. The golden `diff` is empty: the example page's `<form>` has no name, so its tree is unchanged.

The first run of the React test failed on the tree. The form named by `aria-labelledby="form-title"` was missing, while Testing Library's `getByRole("form", { name: "Your details" })` found it. HTML-AAM gives `<form>` the `form` role (and `<section>` the `region` role) when it has an author-given name, so `roleOf` now does the same. A unit test covers named and unnamed `form` and `section`. The React tree the test pins:

```
main
  navigation "Account"
    list
      listitem
        link "Create an account"
  heading "Sign in"
  form "Your details"
    heading "Your details"
    textbox "Email address"
    checkbox "Keep me signed in"
    button "Trouble signing in?"
    img "Example Shop"
    button "Sign in"
```
