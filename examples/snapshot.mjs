// Snapshot the accessibility tree of examples/login.html. Run from the project folder after `npm run build`.
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { snapshotAccessibleTree } from "../dist/index.js";

const dom = new JSDOM(readFileSync(new URL("./login.html", import.meta.url), "utf8"));
const main = dom.window.document.body;
process.stdout.write(snapshotAccessibleTree(main) + "\n");
