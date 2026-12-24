import assert from "node:assert/strict";
import { test } from "node:test";
import { createSearch } from "../src/search.mjs";

export function checkSearch(read, preview) {
  const records = JSON.parse(read("search.mjs").split("\nmountSearch(").at(-1).trim().slice(0,-2));
  const search = createSearch(records);
  const first = query => search(query)[0]?.href;
  test("search indexes every sitemap destination once and uses existing anchors", () => {
    const links = new Set(records.map(row => row.href));
    assert.equal(links.size, records.length);
    const body = read("sitemap.html").split('<main id="main">')[1].split("</main>")[0];
    for (const [,url] of body.matchAll(/href="(\.\/[^"]+)"/g)) assert.ok(links.has(url), url);
    for (const href of links) {
      const [page, id] = href.slice(2).split("#");
      const html = read(page.endsWith("/") ? page+"index.html" : page);
      if (id) assert.ok(html.includes(`id="${id}"`), href);
      assert.ok(!href.includes("archive"));
    }
    assert.equal(records.filter(r => r.board).length, preview ? 44 : 0);
    assert.equal(links.has("./committees.html#run-for-office"), preview);
    assert.ok(records.filter(r => r.href.includes("vote-2026")).every(r => r.historical));
    assert.doesNotMatch(read("search.mjs"), /confirmedBy|reviewOnly|private contact register|data-schedule|data-meeting-config|script.google.com/);
  });
  test("names, partial words, common tasks, spelling and historical records", () => {
    for (const query of ["", "p", "   ", "xzqxzy"]) assert.deepEqual(search(query), []);
    for (const query of ["Pillen","PILL","Pilen","Jim Pillen"]) assert.equal(first(query),"./government.html#governor");
    for (const query of ["legislature","legisltaure","unicameral","district 30"]) assert.equal(first(query),"./government.html#state-representation");
    assert.deepEqual(search("property taxes").slice(0,3).map(r=>r.href.split("#")[1]),["treasurer","assessor","directory"]);
    for (const term of ["legislative calendar", "legislative schedule", "session", "recess", "adjournment", "unicameral calendar"])
      assert.equal(first(term), "./government.html#legislative-session", term);
    assert.equal(first("Nebraska GOP"),"./resources.html#state-party");
    for (const term of ["register to vote", "polling place", "voter registration"]) assert.equal(first(term),"./resources.html#voting");
    assert.equal(first("delegate registration"), "./committees.html#delegate");
    assert.equal(first("state party platform"), "./resources.html#state-party");
    assert.equal(first("statewide events"), "./events.html#state-events");
    if (preview) assert.equal(first("candidate training"), "./committees.html#run-for-office");
    assert.equal(first("donation"),"./index.html#donate");
    assert.equal(first("state party constitution"), "./resources.html#state-constitution");
    assert.ok(search("Truemper").some(r => r.href === "./about.html#history-2025"));
    assert.equal(first("sitemap"),"./sitemap.html#explore");
    assert.equal(first("survey grid"),"./government.html#government-map");
    assert.equal(first("constitution"),"./constitution.html");
    assert.ok(search("Dorn").some(r=>r.href === "./events.html#meeting") || !read("events.html").includes("Senator Myron Dorn"));
    assert.ok(search("Pillen").some(r=>r.historical));
    assert.ok(search("meeting").length > 5);
    if (preview) {
      assert.equal(first("Janet Byars"),"./government.html#school-beatrice");
      assert.equal(first("run for office"),"./committees.html#run-for-office");
    }
  });
}
