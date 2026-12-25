# Issues

- [ ] Password inputs and other types with no ARIA role are left out of the tree, so a changed password label is not caught.
- [ ] CSS-hidden elements (`display: none`) are not excluded unless they also carry `hidden` or `aria-hidden`.
- [ ] `aria-labelledby` with a missing id is ignored, and the name falls through to the other rules without a warning.
- [ ] Only a small set of roles is known from elements. Custom widgets need an explicit `role` attribute.
- [x] The tool has not been run against a real rendered React component in this project. (Done 2026-11-24 in `tests/react.test.tsx`.)
- [x] A `<form>` named with `aria-labelledby` was left out of the tree, although Testing Library (and HTML-AAM) give it the `form` role. Found by the React test. `form` and `section` now map to `form`/`region` when they have an author-given name.
