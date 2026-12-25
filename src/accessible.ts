/**
 * A simplified accessible role and name calculation, good enough to snapshot components in tests.
 *
 * It follows the common cases of accname: aria-labelledby, aria-label, native labels (label[for], wrapping label,
 * alt, value on submit and button inputs), text content for roles that take their name from content, and title.
 * It is not a full implementation of the accname specification. Use it to catch changes, not to certify names.
 */

/** True when the author gave the element a name (HTML-AAM maps `form` and `section` to roles only then). */
function hasAuthorName(el: Element): boolean {
  return ["aria-label", "aria-labelledby", "title"].some((attr) => (el.getAttribute(attr) ?? "").trim() !== "");
}

const IMPLICIT_ROLES: Record<string, (el: Element) => string | null> = {
  a: (el) => (el.hasAttribute("href") ? "link" : null),
  article: () => "article",
  button: () => "button",
  dialog: () => "dialog",
  form: (el) => (hasAuthorName(el) ? "form" : null),
  section: (el) => (hasAuthorName(el) ? "region" : null),
  h1: () => "heading",
  h2: () => "heading",
  h3: () => "heading",
  h4: () => "heading",
  h5: () => "heading",
  h6: () => "heading",
  img: (el) => (el.getAttribute("alt") === "" ? "presentation" : "img"),
  li: () => "listitem",
  main: () => "main",
  nav: () => "navigation",
  ol: () => "list",
  select: () => "combobox",
  table: () => "table",
  textarea: () => "textbox",
  ul: () => "list",
  input: (el) => {
    const type = (el.getAttribute("type") ?? "text").toLowerCase();
    const map: Record<string, string> = {
      button: "button",
      submit: "button",
      reset: "button",
      checkbox: "checkbox",
      radio: "radio",
      range: "slider",
      search: "searchbox",
      email: "textbox",
      tel: "textbox",
      text: "textbox",
      url: "textbox",
      number: "spinbutton",
    };
    return map[type] ?? null;
  },
};

const NAME_FROM_CONTENT = new Set(["button", "link", "heading", "checkbox", "radio", "switch", "tab", "menuitem"]);
const SKIPPED_ROLES = new Set(["none", "presentation", "generic"]);

/** The role an element plays: its first valid explicit role token, otherwise its implicit role, otherwise null. */
export function roleOf(el: Element): string | null {
  const explicit = el.getAttribute("role")?.trim().split(/\s+/)[0];
  if (explicit) return explicit.toLowerCase();
  const implicit = IMPLICIT_ROLES[el.tagName.toLowerCase()];
  return implicit ? implicit(el) : null;
}

function isHidden(el: Element): boolean {
  if (el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true") return true;
  return el.closest("[hidden],[aria-hidden='true']") !== null;
}

function textOf(el: Element): string {
  return (el.textContent ?? "").replace(/\s+/g, " ").trim();
}

function labelledByText(el: Element, seen: Set<Element>): string | null {
  const ids = el.getAttribute("aria-labelledby")?.trim().split(/\s+/) ?? [];
  if (ids.length === 0 || ids[0] === "") return null;
  const parts: string[] = [];
  for (const id of ids) {
    const target = el.ownerDocument?.getElementById(id);
    // A referenced element contributes its own name, or its text when it has none (its role does not matter here).
    if (target && !seen.has(target)) parts.push(nameOf(target, seen) || textOf(target));
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

/** The accessible name of an element, computed from the rules above. */
export function accessibleName(el: Element): string {
  return nameOf(el, new Set());
}

function nameOf(el: Element, seen: Set<Element>): string {
  seen.add(el);
  const byLabelledBy = labelledByText(el, seen);
  if (byLabelledBy) return byLabelledBy;
  const ariaLabel = el.getAttribute("aria-label")?.trim();
  if (ariaLabel) return ariaLabel;

  const tag = el.tagName.toLowerCase();
  if (tag === "img") return (el.getAttribute("alt") ?? "").trim() || (el.getAttribute("title") ?? "").trim();
  if (tag === "input") {
    const type = (el.getAttribute("type") ?? "text").toLowerCase();
    if (["button", "submit", "reset"].includes(type) && el.getAttribute("value")) {
      return (el.getAttribute("value") ?? "").trim();
    }
  }
  const fromLabel = labelText(el);
  if (fromLabel) return fromLabel;

  const role = roleOf(el);
  if (role && NAME_FROM_CONTENT.has(role)) {
    const text = textOf(el);
    if (text) return text;
  }
  return (el.getAttribute("title") ?? "").trim();
}

function labelText(el: Element): string {
  const doc = el.ownerDocument;
  const id = el.getAttribute("id");
  if (id && doc) {
    const forLabel = doc.querySelector(`label[for="${id.replace(/["\\]/g, "\\$&")}"]`);
    if (forLabel) return textOf(forLabel);
  }
  const wrapping = el.closest("label");
  if (wrapping && wrapping !== el) {
    const clone = wrapping.cloneNode(true) as Element;
    clone.querySelectorAll("input,select,textarea").forEach((n) => n.remove());
    return textOf(clone);
  }
  return "";
}

export interface TreeNode {
  role: string;
  name: string;
  children: TreeNode[];
}

/**
 * Build the role-and-name tree under `root`. Elements with no role, and generic or presentational roles, are not
 * listed, but their children are kept at the same depth.
 */
export function accessibilityTree(root: Element): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (node: Element, into: TreeNode[]) => {
    for (const child of Array.from(node.children)) {
      if (isHidden(child)) continue;
      const role = roleOf(child);
      if (role && !SKIPPED_ROLES.has(role)) {
        const entry: TreeNode = { role, name: accessibleName(child), children: [] };
        into.push(entry);
        walk(child, entry.children);
      } else {
        walk(child, into);
      }
    }
  };
  walk(root, out);
  return out;
}

/** A stable text snapshot: one line per node, indented by depth. Quotes are added only when there is a name. */
export function snapshotAccessibleTree(root: Element): string {
  const lines: string[] = [];
  const render = (nodes: TreeNode[], depth: number) => {
    for (const node of nodes) {
      const name = node.name ? ` "${node.name}"` : "";
      lines.push(`${"  ".repeat(depth)}${node.role}${name}`);
      render(node.children, depth + 1);
    }
  };
  render(accessibilityTree(root), 0);
  return lines.join("\n");
}
