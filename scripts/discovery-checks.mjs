import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { meetingEvent, nextMeeting } from "../src/meeting.mjs";

const root = path.resolve(import.meta.dirname, "..");
const content = JSON.parse(fs.readFileSync(path.join(root, "src/content.json")));
const base = content.publicBaseUrl;
const escape = text => text.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");

export function checkDiscovery(read, preview) {
  const dir = path.join(root, preview ? ".local-boards" : "dist");
  const files = fs.readdirSync(dir).filter(file => file.endsWith(".html") && file !== "404.html");
  test("primary pages share consistent canonical, social, structured and sitemap data", () => {
    const titles = new Set(), descriptions = new Set(), photos = new Set();
    const xml = read("sitemap.xml");
    assert.equal(xml.match(/<url>/g).length, files.length);
    for (const file of files) {
      const head = read(file).split("</head>")[0];
      const url = new URL(file === "index.html" ? "" : file, base).href;
      const one = pattern => {
        const matches = [...head.matchAll(pattern)];
        assert.equal(matches.length, 1, file + " " + pattern);
        assert.ok(matches[0][1].trim());
        return matches[0][1];
      };
      const meta = key => one(new RegExp('<meta (?:property|name)="' + key + '" content="([^"]+)">', 'g'));
      const title = one(/<title>([^<]+)<\/title>/g), description = meta("description");
      titles.add(title);
      descriptions.add(description);
      assert.equal(one(/<link rel="canonical" href="([^"]+)">/g), url);
      assert.equal(meta("og:url"), url);
      if (preview) assert.equal(meta("robots"), "noindex, nofollow");
      const photo = meta("og:image");
      photos.add(photo);
      assert.ok(photo.startsWith(base + "assets/web/"));
      const bytes = fs.readFileSync(path.join(dir, photo.slice(base.length)));
      assert.equal(bytes.toString("ascii",8,16), "WEBPVP8 ");
      for (const [axis,offset] of [["width",26],["height",28]]) {
        assert.equal(Number(meta("og:image:" + axis)), bytes.readUInt16LE(offset) & 16383);
      }
      for (const prefix of ["twitter:", "og:"]) {
        assert.equal(meta(prefix+"title"), title);
        assert.equal(meta(prefix+"description"), description);
        assert.equal(meta(prefix+"image"), photo);
        assert.equal(meta(prefix+"image:alt"), meta("og:image:alt"));
      }
      const data = JSON.parse(one(/<script type="application\/ld\+json">([^<]+)<\/script>/g));
      const [org, site, page] = data["@graph"];
      assert.equal(data["@context"], "https://schema.org");
      assert.equal(org["@type"], "Organization");
      assert.equal(org.name, content.name);
      assert.equal(site["@type"], "WebSite");
      assert.equal(site.publisher["@id"], org["@id"]);
      assert.equal(page.isPartOf["@id"], site["@id"]);
      assert.equal(page.url, url);
      assert.equal(escape(page.name), title);
      assert.equal(escape(page.description), description);
      assert.equal(page.image, photo);
      assert.ok(xml.includes(`<url><loc>${url}</loc><lastmod>${page.dateModified}</lastmod></url>`));
      assert.doesNotMatch(head, /confirmedBy|reviewOnly/);
    }
    assert.equal(titles.size, files.length);
    assert.equal(descriptions.size, files.length);
    assert.ok(photos.size > 1);
    assert.match(read("robots.txt"), /User-agent: \*\nAllow: \/\n/);
  });

  test("meeting JSON-LD uses the public meeting details and handles schedule exceptions", () => {
    const html = read("events.html");
    const event = JSON.parse(html.match(/id="meeting-event">([^<]+)/)[1]);
    const meeting = nextMeeting(content.meeting);
    assert.equal(event.startDate, meeting.dateTime);
    assert.equal(event.location.name, meeting.venue);
    assert.equal(event.url, base+"events.html#meeting");
    assert.ok(html.includes('datetime="' + event.startDate + '"'));
    assert.equal(event.organizer["@id"], base+"#organization");
    for (const [status,expected] of [["canceled","EventCancelled"],["rescheduled","EventRescheduled"]]) {
      const changed = meetingEvent({...meeting,status},base+"events.html",base+"#organization");
      assert.equal(changed.eventStatus, "https://schema.org/"+expected);
      if (status === "rescheduled") assert.equal(changed.previousStartDate, meeting.nominalDate);
    }
  });

  test("missing pages share Search, offer static links and remain outside the index", () => {
    const html = read("404.html");
    assert.match(html, /noindex, follow/);
    assert.doesNotMatch(html, /rel="canonical"|application\/ld\+json/);
    assert.doesNotMatch(read("sitemap.xml"),/404\.html/);
    const search = page => page.match(/search\.mjs\?v=[a-f0-9]+/)[0];
    assert.equal(search(html), search(read("sitemap.html")));
    assert.match(html, /id="site-query"/);
    const links = html.split('class="recovery-links"')[1].split("</nav>")[0];
    for (const target of ["government.html","events.html","committees.html","sitemap.html#explore","index.html"])
      assert.ok(links.includes("/"+target+'"'),target);
  });
}

test("invalid metadata fails the build before publication", async () => {
  const { preparePages } = await import("./components/discovery.mjs");
  const metadata = JSON.parse(fs.readFileSync(path.join(root, "src/page-metadata.json")));
  const assets = new Map(JSON.parse(fs.readFileSync(path.join(root, "src/assets.json"))).assets.map(a => [a.id, a]));
  const sample = { "about.html": metadata["about.html"], "contact.html": metadata["contact.html"] };
  const prepare = () => preparePages(Object.keys(sample).map(file => [file]), sample, {}, content, assets);
  for (const field of ["title", "description"]) {
    const saved = sample["contact.html"][field];
    sample["contact.html"][field] = sample["about.html"][field];
    assert.throws(prepare, /unique/);
    sample["contact.html"][field] = saved;
  }
  sample["contact.html"].modified = "2026-02-30";
  assert.throws(prepare, /Invalid content date/);
});
