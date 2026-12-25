import { beforeEach, describe, expect, it } from "vitest";
import { accessibilityTree, accessibleName, roleOf, snapshotAccessibleTree } from "../src/index.js";

function mount(html: string): HTMLElement {
  document.body.innerHTML = `<main id="root">${html}</main>`;
  return document.getElementById("root") as HTMLElement;
}

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("roleOf", () => {
  it("uses an explicit role before the implicit one", () => {
    expect(roleOf(mount(`<div role="button">x</div>`).firstElementChild!)).toBe("button");
  });

  it("maps common elements and input types to their implicit roles", () => {
    const root = mount(`<a href="/x">l</a><input type="checkbox"><input type="email"><select></select><h3>h</h3>`);
    expect(Array.from(root.children).map((el) => roleOf(el))).toEqual(["link", "checkbox", "textbox", "combobox", "heading"]);
  });
});

describe("accessibleName", () => {
  it("names a button from its text content", () => {
    expect(accessibleName(mount(`<button> Save   draft </button>`).querySelector("button")!)).toBe("Save draft");
  });

  it("names an input from a label for= association", () => {
    const root = mount(`<label for="e">Email address</label><input id="e" type="email">`);
    expect(accessibleName(root.querySelector("input")!)).toBe("Email address");
  });

  it("names an input from a wrapping label, without the control's own text", () => {
    const root = mount(`<label>Accept <input type="checkbox"> terms</label>`);
    expect(accessibleName(root.querySelector("input")!)).toBe("Accept terms");
  });

  it("prefers aria-labelledby over aria-label, and joins several ids", () => {
    const root = mount(
      `<span id="a">First</span><span id="b">Second</span><button aria-labelledby="a b" aria-label="ignored">x</button>`,
    );
    expect(accessibleName(root.querySelector("button")!)).toBe("First Second");
  });

  it("uses alt for images and treats alt=\"\" as presentational", () => {
    const root = mount(`<img src="a.png" alt="Store front"><img src="b.png" alt="">`);
    expect(accessibleName(root.querySelector("img")!)).toBe("Store front");
    expect(roleOf(root.querySelectorAll("img")[1])).toBe("presentation");
  });

  it("uses the value of submit buttons", () => {
    expect(accessibleName(mount(`<input type="submit" value="Place order">`).querySelector("input")!)).toBe("Place order");
  });

  it("falls back to title last", () => {
    expect(accessibleName(mount(`<div role="img" title="Logo"></div>`).querySelector("div")!)).toBe("Logo");
  });
});

describe("accessibilityTree and snapshot", () => {
  it("lists roles and names, and keeps children of generic containers at the same depth", () => {
    const root = mount(`
      <nav><ul><li><a href="/">Home</a></li></ul></nav>
      <div><button>Go</button></div>
    `);
    expect(snapshotAccessibleTree(root)).toBe(
      ['navigation', '  list', '    listitem', '      link "Home"', 'button "Go"'].join("\n"),
    );
  });

  it("leaves out hidden elements and their subtrees", () => {
    const root = mount(`<button hidden>Secret</button><button aria-hidden="true">Also hidden</button><button>Shown</button>`);
    expect(accessibilityTree(root).map((n) => n.name)).toEqual(["Shown"]);
  });

  it("changes when an accessible name changes", () => {
    const before = snapshotAccessibleTree(mount(`<button>Submit order</button>`));
    const after = snapshotAccessibleTree(mount(`<button>Place order</button>`));
    expect(before).not.toBe(after);
    expect(after).toBe('button "Place order"');
  });

  it("keeps heading and checkbox names in the snapshot", () => {
    const root = mount(`<h2>Shipping</h2><label><input type="checkbox"> Gift wrap</label>`);
    expect(snapshotAccessibleTree(root)).toBe('heading "Shipping"\ncheckbox "Gift wrap"');
  });
});

describe("form and section roles", () => {
  it("gives form and section a role only when the author names them", () => {
    const root = mount(
      `<form aria-label="Search"></form><form></form><section aria-labelledby="t"><h2 id="t">News</h2></section><section></section>`,
    );
    expect(Array.from(root.children).map((el) => roleOf(el))).toEqual(["form", null, "region", null]);
  });
});
