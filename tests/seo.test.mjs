import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { toolSeo } from "../apps/shared/toolSeo.ts";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const home = read("landing/index.html");
const site = "https://finanzas.dragner.net";

test("each tool linked from the home page has unique metadata and a social card", () => {
  const links = [...home.matchAll(/<a href="(\/[a-z]+\/)"/g)].map(match => match[1]);
  assert.ok(links.length > 0);
  const titles = new Set();
  for (const base of links) {
    const plugin = toolSeo();
    plugin.configResolved({ base });
    const tags = plugin.transformIndexHtml();
    const meta = key => tags.find(tag => (tag.attrs?.property ?? tag.attrs?.name) === key)?.attrs.content;
    const url = site + base;
    assert.equal(tags.find(tag => tag.attrs?.rel === "canonical").attrs.href, url);
    assert.equal(meta("og:url"), url);
    assert.equal(meta("og:image"), meta("twitter:image"));
    const png = readFileSync(new URL("../landing" + new URL(meta("og:image")).pathname, import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    const [app, crumbs] = JSON.parse(tags.find(tag => tag.tag === "script").children)["@graph"];
    assert.equal(app["@type"], "WebApplication");
    assert.equal(app.name, tags.find(tag => tag.tag === "title").children);
    assert.equal(app.description, meta("description"));
    assert.equal(app.author.url, "https://dragner.net/");
    assert.equal(crumbs.itemListElement.at(-1).item, url);
    titles.add(app.name);
  }
  assert.equal(titles.size, links.length);
});
