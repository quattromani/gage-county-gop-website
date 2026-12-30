import { checkDiscovery } from "./discovery-checks.mjs";
import { sessionLabel } from "../src/legislative-session.mjs";
import { checkSearch } from "./search-checks.mjs";
import { centralDay, upcoming, renderAgenda, localMeetingCalendar } from "../src/local-meetings.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { renderMeetingCard, renderMeetingStrip } from "./components/meeting-card.mjs";
import { openExternalLinksInNewTabs } from "./components/external-links.mjs";
import { guestSpeakerLabel, meetingsThrough, nextMeeting, meetingNotice, retainedMeetingText, meetingCalendar, meetingSeriesCalendar, validateMeetingConfig } from "../src/meeting.mjs";
const root = path.resolve(import.meta.dirname, ".."),
  dist = path.join(root, "dist");
const read = (file) => fs.readFileSync(path.join(dist, file), "utf8");
const content = JSON.parse(fs.readFileSync(path.join(root, "src/content.json")));
const currentMeeting = nextMeeting(content.meeting);
const notFoundBasePath = process.env.SITE_BASE_PATH ?? new URL(content.publicBaseUrl).pathname;
function files(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory()
        ? files(path.join(dir, e.name))
        : [path.join(dir, e.name)],
    );
}
const legacyRoutes = JSON.parse(fs.readFileSync(path.join(root, "src/legacy-routes.json")));
const legacyFiles = Object.keys(legacyRoutes).map(slug => path.join(dist, slug, "index.html"));
const htmlFiles = files(dist).filter((f) => f.endsWith(".html") && !legacyFiles.includes(f));
const sitePages = htmlFiles.filter(file => !file.includes("vote-2026") && file !== path.join(dist,"county-map/index.html"));
const h = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
test("Analytics is included once on main pages and omitted from reference and recovery pages", () => {
  for (const file of htmlFiles) {
    const relative = path.relative(dist, file);
    const html = fs.readFileSync(file, "utf8");
    const count = [...html.matchAll(/<script[^>]+src="\.\/analytics\.js\?/g)].length;
    assert.equal(count, relative === "404.html" || relative === "county-map/index.html" || relative.startsWith("vote-2026/") ? 0 : 1, relative);
  }
  for (const file of legacyFiles) assert.doesNotMatch(fs.readFileSync(file, "utf8"), /analytics\.js/);
});
test("Analytics loads only on the secure production host and strips sensitive URL components", () => {
  const settings = JSON.parse(fs.readFileSync(path.join(root, "src/analytics.json")));
  const source = fs.readFileSync(path.join(root, "src/analytics.js"), "utf8");
  for (const address of ["https://www.gagecountygop.org/updates.html?email=private%40example.test#secret", "http://localhost:4173/", "https://quattromani.github.io/gage-county-gop-website/", "http://www.gagecountygop.org/"]) {
    const tags = [];
    const sandbox = {
      window: { localStorage: { getItem: () => null } }, URL, location: new URL(address),
      document: { querySelectorAll: () => [], currentScript: { dataset: settings }, referrer: "https://example.test/start?email=private%40example.test#secret", createElement: () => ({}), head: { appendChild: tag => tags.push(tag) } },
    };
    vm.runInNewContext(source, sandbox);
    if (address.startsWith("https://www.gagecountygop.org/")) {
      assert.equal(tags.length, 1);
      assert.equal(tags[0].src, `https://www.googletagmanager.com/gtm.js?id=${settings.containerId}`);
      assert.equal(tags[0].async, true);
      const options = sandbox.window.dataLayer[0][1];
      assert.equal(options.page_location, "https://www.gagecountygop.org/updates.html");
      assert.equal(options.page_referrer, "https://example.test/start");
      assert.equal(options.allow_google_signals, false);
      assert.equal(options.allow_ad_personalization_signals, false);
      assert.doesNotMatch(JSON.stringify(sandbox.window.dataLayer), /private|secret|user_id/);
    } else {
      assert.equal(tags.length, 0);
      assert.equal(sandbox.window.dataLayer, undefined);
    }
  }
});
test("Analytics choice persists, GPC takes priority, and storage failures do not load tracking", () => {
  const settings = JSON.parse(fs.readFileSync(path.join(root, "src/analytics.json")));
  const labels = JSON.parse(fs.readFileSync(path.join(root, "src/policies.json"))).privacy.sections.find(section => section.id === "analytics").analyticsChoice;
  const source = fs.readFileSync(path.join(root, "src/analytics.js"), "utf8");
  const runChoice = ({ value = null, gpc = false, failRead = false, failWrite = false } = {}) => {
    const state = { value, reloads: 0, tags: [], handlers: {} };
    const status = {};
    const button = { addEventListener: (name, handler) => { state.click = handler; } };
    const control = { dataset: { analyticsChoice: JSON.stringify(labels) }, querySelector: selector => selector === "[data-analytics-status]" ? status : button };
    const sandbox = {
      window: {
        navigator: { globalPrivacyControl: gpc },
        localStorage: {
          getItem: () => { if (failRead) throw new Error("storage blocked"); return state.value; },
          setItem: (key, next) => { if (failWrite) throw new Error("storage blocked"); assert.equal(key, "gage-gop-optional-analytics"); state.value = next; },
        },
        addEventListener: (event, handler) => { state.handlers[event] = handler; },
      },
      URL, location: { protocol: "https:", hostname: settings.productionHost, href: `https://${settings.productionHost}/privacy.html`, reload: () => { state.reloads++; } },
      document: { currentScript: { dataset: settings }, querySelectorAll: () => [control], referrer: "", createElement: () => ({}), head: { appendChild: tag => state.tags.push(tag) } },
    };
    vm.runInNewContext(source, sandbox);
    return { state, status, button, window: sandbox.window };
  };
  const enabled = runChoice();
  assert.equal(enabled.state.tags.length, 1);
  assert.equal(enabled.button.textContent, labels.turnOff);
  enabled.state.click();
  assert.equal(enabled.state.value, "off");
  assert.equal(enabled.state.reloads, 1);
  assert.equal(enabled.window[`ga-disable-${settings.measurementId}`], true);
  const disabled = runChoice({ value: enabled.state.value });
  assert.equal(disabled.state.tags.length, 0);
  assert.equal(disabled.status.textContent, labels.off);
  disabled.state.click();
  assert.equal(disabled.state.value, "on");
  assert.equal(disabled.state.reloads, 1);
  assert.equal(runChoice({ value: disabled.state.value }).state.tags.length, 1);
  for (const options of [{ value: "on", gpc: true }, { failRead: true }]) {
    const result = runChoice(options);
    assert.equal(result.state.tags.length, 0);
    assert.equal(result.button.disabled, true);
    assert.equal(result.window[`ga-disable-${settings.measurementId}`], true);
  }
  const unsaved = runChoice({ failWrite: true });
  unsaved.state.click();
  assert.equal(unsaved.status.textContent, labels.saveError);
  assert.equal(unsaved.state.value, null);
  assert.equal(unsaved.state.reloads, 0);
  enabled.state.handlers.storage({ key: "gage-gop-optional-analytics", newValue: "off" });
  assert.equal(enabled.state.reloads, 2);
});
test("Terms and the Analytics privacy choice are discoverable and share the policy layout", () => {
  for (const file of sitePages) {
    assert.match(fs.readFileSync(file, "utf8"), /href="(?:\.\/|\/)terms\.html"/, file);
  }
  const terms = read("terms.html");
  assert.match(terms, /Terms of use/);
  assert.match(terms, /not a government website/);
  assert.match(terms, /Rights and uses permitted by law still apply/);
  assert.match(terms, /href="\.\/privacy\.html"/);
  assert.match(read("sitemap.xml"), /\/terms\.html/);
  const privacy = read("privacy.html");
  assert.equal([...privacy.matchAll(/id="analytics"/g)].length, 1);
  assert.match(privacy, /data-analytics-choice=/);
  assert.match(privacy, /data-analytics-status role="status"/);
  assert.match(privacy, /data-analytics-toggle hidden/);
  assert.match(privacy, /https:\/\/policies.google.com\/technologies\/partner-sites/);
});
test("the state party appears in Resources and below the footer social links", () => {
  const link = /href="https:\/\/ne\.gop\/"[^>]*>Nebraska Republican Party/;
  const resources = read("resources.html").split("<footer")[0];
  assert.ok(resources.includes(">State party</p>"));
  assert.match(resources, link);
  for (const file of sitePages) {
    const footer = fs.readFileSync(file, "utf8").split('<footer class="site-footer"')[1];
    assert.match(footer.split('class="footer-social"')[1].split('class="footer-bottom"')[0], link, file);
  }
});

test("all generated outbound web links open safely in a new tab", () => {
  let outboundCount = 0;
  const hosts = new Set(["www.gagecountygop.org", "gagecountygop.org"]);
  for (const file of [...htmlFiles, ...legacyFiles]) {
    for (const match of fs.readFileSync(file, "utf8").matchAll(/<a\b[^>]*>/gi)) {
      const tag = match[0];
      const href = tag.match(/\bhref="([^"]*)"/)?.[1];
      if (!href) continue;
      const url = new URL(href.replaceAll("&amp;", "&"), content.publicBaseUrl);
      if (!["https:", "http:"].includes(url.protocol) || hosts.has(url.hostname)) continue;
      outboundCount++;
      assert.match(tag, /\btarget="_blank"/, `${file}: ${href}`);
      const rel = new Set((tag.match(/\brel="([^"]*)"/)?.[1] || "").split(/\s+/));
      assert.ok(rel.has("noopener") && rel.has("noreferrer") && !rel.has("opener"), `${file}: ${href}`);
      assert.match(tag, /aria-description="Opens in a new tab"/);
    }
  }
  assert.ok(outboundCount > 0, "the full-page scan must include external links");
});
test("outbound link handling preserves local links, schemes, attributes, and executable source", () => {
  const local = '<a href="./privacy.html">Privacy</a><a href="https://gagecountygop.org/">Home</a><a href="#main">Skip</a><a href="mailto:party@example.test">Email</a><a href="tel:123">Call</a><a href="webcal://example.test/event.ics">Subscribe</a><a href="./file.pdf" download>PDF</a>';
  const source = '<script>const example = \'<a href="https://example.test">example</a>\';</script><!-- <a href="https://example.test">comment</a> -->';
  assert.equal(openExternalLinksInNewTabs(local + source, content.publicBaseUrl), local + source);
  for (const link of ["<a href='//example.test/?x=1&amp;y=2' rel='nofollow opener' target='_self' data-label='a > b'>Link</a>", '<a href=https://example.test download>File</a>']) {
    const result = openExternalLinksInNewTabs(link, content.publicBaseUrl);
    assert.match(result, /target="_blank"/);
    assert.match(result, /noopener noreferrer/);
    assert.equal(openExternalLinksInNewTabs(result, content.publicBaseUrl), result);
    if (link.includes("nofollow")) {
      assert.match(result, /rel="nofollow noopener noreferrer"/);
      assert.ok(result.includes("data-label='a > b'"));
    }
  }
});
test("all local page links, assets, and fragment destinations resolve under a repository base path", () => {
  for (const file of [...htmlFiles, ...legacyFiles]) {
    const html = fs.readFileSync(file, "utf8");
    for (const m of html.matchAll(/(?:href|src)="([^"<>]+)"/g)) {
      const url = m[1];
      if (/^(https?:|mailto:|tel:|webcal:|data:)/.test(url)) continue;
      let [relative, fragment] = url.split("#");
      if (url.startsWith("/")) {
        assert.equal(path.relative(dist, file), "404.html", "ordinary pages must retain relative paths: " + url);
        assert.ok(relative.startsWith(notFoundBasePath), "404 URL escapes the deployment base: " + url);
        relative = relative.slice(notFoundBasePath.length) || "./";
      }
      let dest = path.resolve(
        path.dirname(file),
        decodeURIComponent(relative.split("?")[0] || path.basename(file)),
      );
      if (fs.existsSync(dest) && fs.statSync(dest).isDirectory())
        dest = path.join(dest, "index.html");
      assert.ok(fs.existsSync(dest), `${path.relative(dist, file)}: ${url}`);
      if (fragment && dest.endsWith(".html"))
        assert.ok(
          fs
            .readFileSync(dest, "utf8")
            .includes(`id="${decodeURIComponent(fragment)}"`),
          `${dest} lacks ${fragment}`,
        );
    }
  }
});
test("404 assets, navigation, and fragments resolve from shallow and nested missing URLs", () => {
  const html = read("404.html");
  const origin = "https://example.test";
  const urls = [...html.matchAll(/(?:href|src)="([^"<>]+)"/g)].map(match => match[1]);
  for (const missing of ["missing.html", "missing/deep/page.html", "missing/deep/"]) {
    const requested = new URL(notFoundBasePath + missing, origin);
    const declaredBase = html.match(/<base\b[^>]*href="([^"<>]+)"/);
    const effectiveBase = declaredBase ? new URL(declaredBase[1], requested) : requested;
    const resolved = urls.filter(url => !/^(https?:|mailto:|tel:|webcal:|data:)/.test(url)).map(url => {
      const actual = new URL(url, effectiveBase);
      assert.equal(actual.origin, origin);
      if (url.startsWith("#")) {
        assert.equal(actual.pathname, requested.pathname, "fragment must remain on the displayed missing page");
        assert.ok(html.includes(`id="${actual.hash.slice(1)}"`));
      } else {
        assert.ok(actual.pathname.startsWith(notFoundBasePath));
        const relative = decodeURIComponent(actual.pathname.slice(notFoundBasePath.length));
        const destination = path.resolve(dist, relative || "index.html");
        assert.ok(fs.existsSync(destination), `${missing}: ${url} resolves to missing ${relative}`);
        if (actual.hash && destination.endsWith(".html")) {
          assert.ok(fs.readFileSync(destination, "utf8").includes(`id="${actual.hash.slice(1)}"`));
        }
      }
      return actual;
    });
    for (const required of ["", "style.css", "site.js", "contact-form.js", "search.mjs", "favicon.svg"]) {
      assert.ok(resolved.some(url => url.pathname === notFoundBasePath + required), `${missing}: missing working ${required}`);
    }
  }
});
test("source inventory is complete and original asset hashes remain intact", () => {
  const data = JSON.parse(
    fs.readFileSync(path.join(root, "source-snapshot/inventory.json")),
  );
  assert.equal(data.pages.length, 24);
  assert.equal(data.assets.length, 36);
  for (const p of data.pages) {
    assert.ok(!p.error, p.url);
    assert.ok(
      fs.existsSync(path.join(root, "source-snapshot", p.slug + ".html")),
    );
  }
  for (const a of data.assets) {
    assert.ok(!a.error, a.url);
    assert.equal(
      crypto
        .createHash("sha256")
        .update(fs.readFileSync(path.join(root, a.path)))
        .digest("hex"),
      a.sha256,
    );
  }
  const { assets } = JSON.parse(
    fs.readFileSync(path.join(root, "src/assets.json")),
  );
  assert.equal(new Set(assets.map((a) => a.id)).size, assets.length);
  assert.equal(new Set(assets.map((a) => a.webPath)).size, assets.length);
  for (const entry of assets) {
    assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.match(
      entry.webPath,
      /^assets\/web\/(people|places|events|documents|brand|archive)\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|png|svg)$/,
    );
    assert.equal(
      crypto
        .createHash("sha256")
        .update(fs.readFileSync(path.join(root, entry.sourcePath)))
        .digest("hex"),
      entry.sourceSha256,
    );
    if (entry.webPath.startsWith("assets/web/archive/")) {
      assert.ok(!fs.existsSync(path.join(dist, entry.webPath)), entry.id);
      continue;
    }
    assert.ok(fs.existsSync(path.join(dist, entry.webPath)), entry.id);
    if (entry.legacyWebPath)
      assert.deepEqual(
        fs.readFileSync(path.join(dist, entry.legacyWebPath)),
        fs.readFileSync(path.join(dist, entry.webPath)),
      );
  }
  for (const original of data.assets) {
    assert.ok(
      assets.some((entry) => entry.sourcePath === original.path),
      original.path,
    );
  }
});
test("platform wording remains faithful to preserved source text", () => {
  const data = JSON.parse(
    fs.readFileSync(path.join(root, "source-snapshot/inventory.json")),
  );
  for (const text of data.pages
    .find((p) => p.slug === "nebraska-platform")
    .text.slice(1)
    .filter((t) => t !== t.toUpperCase()))
    assert.ok(read("platform.html").includes(h(text)));
  assert.match(read("platform.html"), /<h1>GAGE COUNTY GOP PLATFORM<\/h1>/);
});
test("constitution transcription renders every source unit and retains the five original pages", () => {
  const source = JSON.parse(fs.readFileSync(path.join(root, "src/constitution.json"), "utf8"));
  const html = read("constitution.html");
  assert.equal(source.articles.length, 7);
  assert.equal(source.sourcePages.length, 5);
  assert.ok(html.includes(`<h1>${h(source.title)}</h1>`));
  for (const article of source.articles) {
    assert.ok(html.includes(`<h2>${h(article.heading)}</h2>`), article.id);
    for (const clause of article.clauses || []) {
      for (const unit of [clause.label, clause.text, clause.after, ...(clause.items || [])].filter(Boolean))
        assert.ok(html.includes(h(unit)), `${article.id}: ${unit.slice(0, 60)}`);
    }
    for (const paragraph of article.paragraphs || [])
      assert.ok(html.includes(h(paragraph)), article.id);
  }
  for (const [index, sourcePath] of source.sourcePages.entries()) {
    assert.ok(html.includes(`href="./${sourcePath}"`), sourcePath);
    assert.deepEqual(fs.readFileSync(path.join(dist, sourcePath)), fs.readFileSync(path.join(root, sourcePath)));
    assert.ok(html.includes(`Open original page ${index + 1}`));
  }
  assert.match(html, /\[redacted in source\]/);
  assert.match(read("resources.html"), /href="\.\/constitution\.html"/);
});
test("Get involved keeps volunteer signups separate from the four party guides", () => {
  const html = read("committees.html");
  const contentStart = html.indexOf('id="party-organization"');
  const teams = JSON.parse(fs.readFileSync(path.join(root, "src/participation.json"), "utf8")).ways;
  for (const team of teams) {
    const start = html.indexOf(`<article id="${team.id}">`);
    assert.ok(start > 0 && start < contentStart, team.title);
    assert.ok(html.slice(start, html.indexOf("</article>", start)).includes(`data-contact-team="${h(team.title)}"`));
  }
  const guide = html.slice(contentStart, html.indexOf("</section>", contentStart));
  assert.match(html, /href="#volunteer-teams"[^]*href="#party-organization"/);
  assert.doesNotMatch(guide, /data-contact-open|notari[sz]|run-for-office/);
  const topics = [...guide.matchAll(/<details>([\s\S]*?)<\/details>/g)].map(m => m[1]);
  assert.equal(topics.length, 4);
  const actions = [content.stateParty.contact, `mailto:${content.email}?subject=County%20convention`, "./government.html#government-map", "./about.html#leadership"];
  const articles = [["i", "iii"], ["iii", "iv"], ["iii", "iv"], ["iv"]];
  topics.forEach((topic, i) => {
    assert.ok(topic.includes(`href="${actions[i]}"`));
    assert.deepEqual([...topic.matchAll(/href="\.\/constitution\.html#article-([iv]+)"/g)].map(m => m[1]), articles[i]);
  });
  assert.match(topics[0], /Nebraska Republican Party between January 1 and March 1/);
  assert.match(topics[1], /March 15 and April 15 in even-numbered years/);
  assert.match(topics[2], /in writing before the third meeting/);
  assert.match(topics[3], /delegates elect the chair, vice chair, secretary and treasurer/);
});
test("every website page has landmarks, one h1, language, and image alternatives", () => {
  for (const file of sitePages) {
    const html = fs.readFileSync(file, "utf8");
    assert.equal((html.match(/<h1\b[^>]*>/g) || []).length, 1);
    assert.match(html, /<html\b[^>]*\blang="en"[^>]*>/);
    assert.match(html, /<main id="main">/);
    assert.doesNotMatch(html, /[↗→↓↑←]/, "Use vector link icons, not platform-dependent arrow characters");
    for (const icon of html.matchAll(/<svg\b[^>]*aria-hidden="true"[^>]*>/g)) {
      assert.match(icon[0], /focusable="false"/);
      assert.match(icon[0], /stroke="currentColor"/);
    }
    for (const image of html.matchAll(/<img\b[^>]+>/g))
      assert.match(image[0], /alt="[^"]*"/);

  }
});
test("gallery links have distinct descriptions and reused photos keep the same alt text", () => {
  const gallery = read("events.html").split('id="gallery"')[1].split("</section>")[0];
  const images = [...gallery.matchAll(/<img src="([^"]+)" alt="([^"]*)"[^>]*><\/a><figcaption>([^<]+)<\/figcaption>/g)];
  assert.ok(images.length > 0);
  assert.equal(images.length, gallery.split("<img ").length - 1);
  const descriptions = new Map();
  for (const [,src,alt,caption] of images) {
    assert.ok(alt.trim() && alt !== caption, src);
    descriptions.set(src,alt);
  }
  assert.equal(new Set(descriptions.values()).size, images.length);
  for (const [,src,alt] of read("index.html").matchAll(/<img src="([^"]+)" alt="([^"]*)"/g)) {
    if (descriptions.has(src)) assert.equal(alt, descriptions.get(src), src);
  }
  for (const leader of content.leaders.filter(person => person.image)) {
    assert.ok(read("about.html").includes(`alt="Portrait of ${h(leader.name)}"`));
  }
});

test("voter card renders exactly the imported inclusion set and keeps judicial retention separate", () => {
  const data = JSON.parse(
    fs.readFileSync(
      path.join(
        root,
        "vendor/voter-card/src/data/elections/2026/election-directory.json",
      ),
    ),
  );
  const aff = new Map(data.affiliations.map((a) => [a.affiliationId, a]));
  const expected = data.candidacies
    .filter(
      (r) =>
        r.electionStageGroup === "current-general-election" &&
        aff.get(r.affiliationId).label === "Republican" &&
        aff.get(r.affiliationId).sourceId,
    )
    .map((r) => r.candidacyId)
    .sort();
  const html = read("vote-2026/index.html");
  assert.deepEqual(
    [...html.matchAll(/data-candidacy="([^"]+)"/g)].map((m) => m[1]).sort(),
    expected,
  );
  assert.match(html, /id="judicial-retention"/);
  assert.match(html, /not an official ballot/);
  assert.ok(!html.includes('type="checkbox"'));
  assert.match(html, /href="\.\.\/"/);
  assert.ok(html.includes(new URL("vote-2026/calendar/", content.publicBaseUrl).href.replace("https:", "webcal:")));
});
test("card downloads and calendars retain upstream bytes and all five milestones", () => {
  for (const [src, dest] of [
    ["gage-county-gop-2026-mobile-card.pdf", "candidate-card.pdf"],
    ["gage-county-gop-2026-mobile-card.png", "candidate-card.png"],
    ["gage-county-gop-2026-candidate-flyer.pdf", "print-flyer.pdf"],
  ])
    assert.deepEqual(
      fs.readFileSync(path.join(root, "vendor/voter-card/output/pdf", src)),
      fs.readFileSync(path.join(dist, "vote-2026/assets", dest)),
    );
  const ics = read("vote-2026/calendar/all-dates.ics");
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 5);
  assert.ok(!ics.replaceAll("\r\n", "").includes("\n"));
  assert.ok(!fs.existsSync(path.join(dist, "sw.js")));
});
test("card offline worker handles save, offline retrieval, and scope boundaries", async () => {
  const handlers = {},
    cache = new Map();
  let online = true;
  const scope = "https://example.com/gage-county-gop-website/vote-2026/";
  const norm = (k) => (typeof k === "string" ? k : k.url);
  const caches = {
    keys: async () => [...cache.keys()],
    delete: async (k) => cache.delete(k),
    open: async (key) => {
      if (!cache.has(key)) cache.set(key, new Map());
      const entries = cache.get(key);
      return {
        match: async (k) => entries.get(norm(k))?.clone(),
        addAll: async (requests) => {
          for (const req of requests)
            entries.set(req.url, new Response("saved:" + req.url));
        },
      };
    },
  };
  const self = {
    registration: { scope },
    clients: { claim: async () => {} },
    skipWaiting() {},
    addEventListener: (n, fn) => (handlers[n] = fn),
  };
  vm.runInNewContext(read("vote-2026/sw.js"), {
    self,
    caches,
    URL,
    Request,
    Response,
    fetch: async () => {
      if (!online) throw Error("offline");
      return new Response("network");
    },
  });
  let pending, result;
  handlers.message({
    data: { type: "SAVE" },
    ports: [{ postMessage: (r) => (result = r) }],
    waitUntil: (p) => (pending = p),
  });
  await pending;
  assert.ok(result);
  online = false;
  let response;
  handlers.fetch({
    request: { url: scope, method: "GET", mode: "navigate" },
    respondWith: (p) => (response = p),
  });
  assert.ok(response);
  assert.match(await (await response).text(), /saved:/);
  let intercepted = false;
  handlers.fetch({
    request: {
      url: "https://example.com/gage-county-gop-website/about.html",
      method: "GET",
      mode: "navigate",
    },
    respondWith: () => (intercepted = true),
  });
  assert.equal(intercepted, false);
});
test("public build excludes source archive and migration language, with recurring meeting details", () => {
  assert.ok(!fs.existsSync(path.join(dist, "archive.html")));
  assert.ok(!fs.existsSync(path.join(dist, "source-snapshot")));
  assert.ok(!fs.existsSync(path.join(dist, "_brand-review")));
  assert.ok(!fs.existsSync(path.join(dist, "assets/web/archive")));
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(
      html,
      /archive\.html|source website|Current website|Source record|Source notice|Source captured|Website redesign preview|source leadership page|legacy office lists|imported GOP publication/i,
      file,
    );
    if (!file.endsWith("platform.html"))
      assert.doesNotMatch(
        html,
        /<a\b[^>]*href="https?:\/\/(?:www\.)?gagecountygop\.org(?:\/|")/i,
        file,
      );
  }
  for (const file of ["index.html", "events.html"]) {
    assert.ok(read(file).includes(currentMeeting.dateLabel));
    assert.ok(read(file).includes(`datetime="${currentMeeting.dateTime}"`));
    assert.doesNotMatch(
      read(file),
      /confirm the date|does not specify a year/i,
    );
  }
});

test("meeting actions open a portable calendar event at the confirmed Central time", () => {
  const filename = `gage-county-gop-meeting-${currentMeeting.date}.ics`;
  const link = `./calendar/${filename}`;
  for (const name of ["index.html", "events.html", "contact.html"]) {
    assert.ok(read(name).includes(`href="${link}" type="text/calendar" download="${filename}"`), name);
    assert.doesNotMatch(
      read(name),
      /mailto:[^"]+subject=County%20GOP%20meeting/,
    );
  }
  const calendar = read(link.slice(2));
  assert.equal((calendar.match(/BEGIN:VEVENT/g) || []).length, 1);
  assert.ok(calendar.includes(`DTSTART:${new Date(currentMeeting.dateTime).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}\r\n`));
  assert.match(calendar, /SUMMARY:Gage County GOP meeting/);
  assert.match(
    calendar,
    /LOCATION:402 Sports Bar & Grill\\, Beatrice\\, Nebraska/,
  );
  assert.doesNotMatch(calendar, /DTEND:|DURATION:|ATTENDEE:|ORGANIZER:/);
  assert.ok(!calendar.replaceAll("\r\n", "").includes("\n"));
  for (const line of calendar.split("\r\n"))
    assert.ok(Buffer.byteLength(line) <= 75);
  const unfolded = calendar.replaceAll("\r\n ", "");
  assert.match(unfolded, /X-WR-CALNAME:Gage County GOP Meetings/);
  assert.doesNotMatch(unfolded, /URL:https:\/\/quattromani/);
  assert.match(
    unfolded,
    /URL:https:\/\/www.gagecountygop.org\/\r\n/,
  );
});

test("second Tuesday advances after meeting day in Central time, across years and DST", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "src/content.json"), "utf8")).meeting;
  const cases = [
    ["2026-11-20T12:00:00Z", "2026-12-08", "-06:00"],
    ["2026-12-09T05:59:00Z", "2026-12-08", "-06:00"],
    ["2026-12-09T06:00:00Z", "2027-01-12", "-06:00"],
    ["2027-03-09T12:00:00Z", "2027-03-09", "-06:00"],
    ["2027-03-10T06:00:00Z", "2027-04-13", "-05:00"],
    ["2027-11-09T12:00:00Z", "2027-11-09", "-06:00"],
  ];
  for (const [instant, date, offset] of cases) {
    const meeting = nextMeeting(config, new Date(instant));
    assert.equal(meeting.date, date, instant);
    assert.equal(meeting.dateTime, `${date}T19:00:00${offset}`, instant);
    assert.equal(meeting.venue, "402 Sports Bar & Grill");
    assert.match(meetingCalendar(meeting, config.calendarUpdatedAt), /LOCATION:402 Sports Bar & Grill\\, Beatrice\\, Nebraska/);
  }
  assert.ok(read("index.html").includes(`data-meeting-month>${currentMeeting.monthLabel}</span><strong data-meeting-day>${currentMeeting.dayLabel}</strong>`));
  for (const file of ["index.html", "events.html", "contact.html"])
    assert.match(read(file), /data-meeting-calendar/);
});

test("Monthly import uses a local-time series with daylight saving transitions", () => {
  const link = './calendar/gage-county-gop-meetings.ics';
  for (const file of ["index.html", "events.html", "contact.html"]) {
    assert.match(read(file), /Add monthly meetings/);
    assert.ok(read(file).includes(`href="${link}" type="text/calendar" download="gage-county-gop-meetings.ics"`));
  }
  const config = JSON.parse(fs.readFileSync(path.join(root, "src/content.json"))).meeting;
  const series = meetingSeriesCalendar({ ...config, guestSpeakers: [] });
  assert.equal((series.match(/BEGIN:VEVENT/g) || []).length, 1);
  assert.match(series, /DTSTART;TZID=America\/Chicago:20261208T190000\r\n/);
  assert.match(series, /RRULE:FREQ=MONTHLY;BYDAY=2TU\r\n/);
  assert.match(series, /TZOFFSETFROM:-0600\r\nTZOFFSETTO:-0500/);
  assert.match(series, /TZOFFSETFROM:-0500\r\nTZOFFSETTO:-0600/);
  assert.doesNotMatch(series, /DTEND:|DURATION:|ATTENDEE:|ORGANIZER:/);
  for (const line of series.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
});

test("donation and completed-election references preserve the intended destinations and tab behavior", async () => {
  const content = JSON.parse(fs.readFileSync(path.join(root, "src/content.json"), "utf8"));
  const qrSource = JSON.parse(fs.readFileSync(path.join(root, content.donation.qrSource || "src/donation-qr.json"), "utf8"));
  assert.equal(crypto.createHash("sha256").update(content.donation.url).digest("hex"), qrSource.payloadSha256);
  const home = read("index.html");
  assert.equal(home.split(`href="${h(content.donation.url)}"`).length - 1, 2);
  assert.match(home, /id="donate"/);
  assert.doesNotMatch(home, /class="election-band"/);
  assert.ok(home.indexOf('id="election-resources"') > home.indexOf('id="donate"'));
  const references = home.match(/<section class="election-references[\s\S]*?<\/section>/)[0];
  assert.match(references, /Completed election cycle \/ 2026/);
  const cardLink = references.match(/<a href="\.\/vote-2026\/"[^>]*>/)[0];
  assert.doesNotMatch(cardLink, /target=/);
  assert.match(references, /href="https:\/\/partyreveal\.com\/" target="_blank" rel="noopener noreferrer"/);
  for (const file of sitePages) {
    const html = fs.readFileSync(file, "utf8");
    const headerNav = html.match(/<nav class="desktop-nav"[^>]*>(.*?)<\/nav>/)[1];
    const prefix = path.basename(file) === "404.html" ? notFoundBasePath : "./";
    assert.ok(headerNav.endsWith(`href="${prefix}#donate">Donate</a>`));
  }
  const { renderElectionBand } = await import("./components/election-band.mjs");
  assert.match(renderElectionBand(content, ""), /Keep your voter card close/);
});

test("government guide has sourced officeholders and contact routes with main menu, homepage and footer access", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "src/government.json"), "utf8"));
  const page = read("government.html");
  assert.deepEqual(data.board.districts.map((entry) => entry.district), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(data.offices.length, 8);
  assert.equal(new Set(data.offices.map((entry) => entry.id)).size, 8);
  for (const entry of [data.state, ...data.board.districts, ...data.offices, ...data.services]) {
    if (entry.personId) assert.ok(page.includes(h(data.people[entry.personId].name)), entry.personId);
    assert.match(entry.phone, /^\d{3}-\d{3}-\d{4}$/);
    assert.ok(page.includes(`href="tel:+1${entry.phone.replace(/\D/g, "")}"`));
    if (entry.email) assert.ok(page.includes(`href="mailto:${h(entry.email)}"`));
    for (const id of entry.sourceIds) {
      assert.ok(data.sources[id], id);
      assert.equal(data.sources[id].checkedAt, data.checkedAt);
      assert.match(new URL(data.sources[id].url).hostname, /^(?:www\.)?(?:gagecountyne\.gov|nebraskalegislature\.gov|extension\.unl\.edu)$/);
      assert.ok(page.includes(`href="${h(data.sources[id].url)}"`), id);
    }
  }
  for (const file of sitePages) {
    const html = fs.readFileSync(file, "utf8");
    const header = html.match(/<header class="site-header">(.*?)<\/header>/)[1];
    const prefix = path.basename(file) === "404.html" ? notFoundBasePath : "./";
    const current = path.basename(file) === "government.html" ? ' aria-current="page"' : "";
    const href = `href="${prefix}government.html"`;
    for (const label of ["Main navigation", "Mobile navigation"]) {
      const nav = header.split(`aria-label="${label}">`)[1].split("</nav>")[0];
      assert.ok(nav.includes(`<a${current} ${href}>Government Guide</a>`), file);
    }
    const footer = html.split('<footer class="site-footer"')[1];
    assert.ok(!footer.includes(">Government Guide</a>"), file);
    assert.ok(footer.includes(`href="${prefix}resources.html"`) && footer.includes(">Resources</a>"), file);
    for (const label of ["Main navigation", "Mobile navigation"]) {
      const nav = header.split(`aria-label="${label}">`)[1].split("</nav>")[0];
      assert.ok(nav.includes(`href="${prefix}sitemap.html"><svg`) && nav.includes("</svg>Search</a>"), file);
      assert.doesNotMatch(nav, /resources\.html/);
    }
    if (current) {
      assert.doesNotMatch(header, /class="nav-parent"/);
      assert.doesNotMatch(html, /aria-label="Breadcrumb"/);
    }
  }
  const home = read("index.html");
  const meetingPosition = home.indexOf('class="meeting-card"');
  const bannerPosition = home.indexOf('class="government-banner"');
  const donationPosition = home.indexOf('class="donate-band"');
  assert.ok(meetingPosition < bannerPosition && bannerPosition < donationPosition);
  assert.match(page, /Directory listings may lag appointments or term changes/);
  assert.doesNotMatch(JSON.stringify(data.people), /affiliation|Republican|Democrat/i);
});

test("legislative calendar uses Central dates and requires confirmation of adjournment", () => {
  const session = { start: "2027-01-06", end: "2027-06-04" };
  const label = time => sessionLabel(session, new Date(time));
  assert.equal(label("2027-01-06T05:59Z"), "Upcoming session");
  assert.equal(label("2027-01-06T06:00Z"), "Regular session schedule");
  assert.equal(label("2027-06-05T04:59Z"), "Regular session schedule");
  assert.equal(label("2027-06-05T05:00Z"), "Check the calendar for updates");
  session.adjourned = "2027-06-03";
  assert.equal(label("2027-06-04T12:00Z"), "Between regular sessions");
  const page = read("government.html");
  assert.match(page, /id="state-representation"[^]*id="legislative-session"[^]*class="office-group">Statewide offices/);
  const current = JSON.parse(fs.readFileSync(path.join(root, "src/government.json"))).state.session;
  assert.ok(page.includes(h(current.pdf)));
  if (current.tentative) assert.match(page, /Tentative session calendar/);
});

test("state and congressional directories link each office and keep the local delegation first", () => {
  const { state, directories: d } = JSON.parse(fs.readFileSync(path.join(root, "src/government.json")));
  const page = read("government.html");
  assert.deepEqual(d.state.offices.map(entry => entry.id).sort(), [
    "attorney-general", "governor", "lieutenant-governor", "secretary-of-state", "state-auditor", "state-treasurer"
  ]);
  assert.equal(d.resources.districtBills.personId, state.personId);
  assert.equal(d.federal.length, 5);
  assert.equal(d.federal.filter(entry => entry.title === "U.S. Senator").length, 2);
  const split = page.indexOf('class="other-districts"');
  assert.ok(split > page.indexOf('id="federal-offices"'));
  for (const entry of [...d.state.offices, ...d.federal]) {
    const start = page.indexOf(`class="official-row" id="${entry.id}"`);
    assert.ok(start > 0, entry.id);
    assert.equal(start > split, ["house-1","house-2"].includes(entry.id));
    const row = page.slice(start, page.indexOf("</article>", start));
    for (const value of [entry.name, entry.title, entry.link, "tel:+1" + entry.phone.replace(/\D/g, "")])
      assert.ok(row.includes(h(value)), value);
    if (!entry.summary) {
      assert.ok(row.includes("January " + entry.termEnds));
      assert.ok(row.includes("election in " + entry.nextElection));
    }
  }
  for (const item of Object.values(d.resources)) assert.ok(page.includes(h(item.url)), item.title);
  assert.ok(page.includes(`datetime="${d.checkedAt}"`));
  assert.ok(read("state-offices/index.html").includes("government.html#state-offices"));
});

test("community contacts and district descriptions work independently of the map and held board guide", () => {
  const { board, directories: d } = JSON.parse(fs.readFileSync(path.join(root, "src/government.json")));
  const page = read("government.html");
  assert.equal(board.districts.length, 7);
  for (const district of board.districts) {
    assert.ok(district.coverage && page.includes(h(district.coverage)));
  }
  assert.equal(d.cities.length, 3);
  assert.equal(d.villages.length, 9);
  const community = page.slice(page.indexOf('id="communities"'), page.indexOf('id="county-offices"'));
  for (const entry of [...d.cities, ...d.villages]) {
    assert.ok(community.includes(h(entry.name)), entry.name);
    assert.ok((entry.link || entry.address) && community.includes(h(entry.link || entry.address)));
    for (const hold of entry.reviewOnly || []) assert.ok(!page.includes(h(hold.name)), hold.office);
  }
  assert.ok(read("county-offices-1/index.html").includes("government.html#communities"));
  assert.doesNotMatch(page, /id="(local-boards|run-for-office)"|Thinking about running for local office/i);
});

test("public county map, representative lookup and no-script directory share the civic snapshot", () => {
  const government = JSON.parse(fs.readFileSync(path.join(root,"src/government.json")));
  const page = read("government.html");
  const folder = path.join(dist,"county-map");
  const published = files(folder).map(f => path.relative(folder,f)).sort();
  assert.deepEqual(published, ["address-search.css","address-search.js","data/addresses.js","data/atlas.js","data/boundaries.js","data/detail.js","data/representatives.js","data/schools.js","index.html","map.css","map.js"]);
  for (const file of published) {
    const source = read("county-map/" + file);
    assert.ok(!/assessor|residential|MIPS|marketLine|Parcel_ID|ASSRLOC|data-layer="markets"/i.test(source), file);
    if (file.endsWith(".js")) new vm.Script(source);
  }
  const map = read("county-map/index.html");
  assert.match(map, /name="robots" content="noindex, follow"/);
  assert.doesNotMatch(map, /analytics\.js|data\/detail\.js/);
  assert.match(map, /data-layer="districts" checked/);
  assert.deepEqual([...map.matchAll(/data-layer="(\w+)"/g)].map(m=>m[1]),
    ["districts","wards","places","roads","water","schools","townships","sections","parcels"]);
  assert.match(page, /<iframe title="[^"]+" src="\.\/county-map\/index.html"/);
  assert.ok(page.indexOf('id="map-instructions"') < page.indexOf("<iframe"));
  assert.ok(page.indexOf("<iframe") < page.indexOf('id="directory"'));
  assert.doesNotMatch(page, /Board agendas and minutes|Don Schuller|Dave Swavely|data-supervisor-explorer/);
  const data = file => JSON.parse(read("county-map/"+file+".js").split(" = ").slice(1).join(" = ").trim().slice(0,-1));
  assert.ok(page.indexOf('id="guide-address"') > page.indexOf('id="map-heading"'));
  assert.ok(page.indexOf('id="guide-address"') < page.indexOf('id="map-instructions"'));
  assert.doesNotMatch(page, /Open full map|href="[^"]*county-map\/index.html"/);
  assert.match(map, /id="address"[^>]+role="combobox"/);
  const addresses = data("data/addresses");
  assert.ok(addresses.length > 11000 && addresses.every(row=>row.length===5 && [0,1].includes(row[4])));
  assert.ok(addresses.some(([a,t])=>a==="612 Grant St" && t==="Beatrice"));
  assert.doesNotMatch(read("county-map/address-search.js"), /fetch\(|geolocation|localStorage|sessionStorage|XMLHttpRequest/);
  const roster = data("data/representatives");
  const contacts = roster.contacts;
  assert.match(map, /data-layer="schools" aria-controls="areas">/);
  const schools = data("data/schools").features;
  assert.deepEqual(schools.map(s=>s.properties.number).sort(),
    ["34-0001","34-0015","34-0034","34-0100","48-0300","55-0160","67-0069","76-0002","76-0082"]);
  const boundaries = data("data/boundaries");
  const parcels = data("data/detail").parcels.features;
  assert.ok(parcels.every(f=>Object.keys(f.properties).join()==="id"));
  assert.equal(parcels.length, data("data/atlas").county.features[0].properties.parcels);
  assert.deepEqual(Object.keys(boundaries), ["districts","wards"]);
  for (const {district,personId,phone,email} of government.board.districts) {
    assert.equal(roster.supervisors[district],government.people[personId].name);
    assert.deepEqual(contacts[district],{phone,email});
    assert.ok(page.includes(`id="supervisor-district-${district}"`));
  }
  assert.match(page, /Click or tap your area on the map to see who represents you/);
  assert.doesNotMatch(map + read("county-map/map.js") + JSON.stringify(roster), /won on|elected on|election results|ballot|winner|votes/i);
  for (const members of Object.values(roster.council)) {
    assert.equal(members.length, 2);
    assert.ok(members.every(member => member && page.includes(h(member))));
  }
  function contains([x,y], ring) {
    let inside=false;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [x1,y1]=ring[i], [x2,y2]=ring[j];
      if ((y1>y)!==(y2>y) && x<(x2-x1)*(y-y1)/(y2-y1)+x1) inside=!inside;
    }
    return inside;
  }
  // Check all county districts, all four city wards and both portions of Ward 3.
  for (const [x,y,district,ward] of [[-96.57465,40.40072,1],[-96.79956,40.37159,2],
    [-96.71793,40.22644,3],[-96.72211,40.27033,4,2],[-96.73608,40.27955,5,4],
    [-96.57673,40.17508,6],[-96.80313,40.13695,7],[-96.75559,40.29374,2,3],
    [-96.75278,40.26049,7,3],[-96.74448,40.25081,3,1]]) {
    for (const [layer,number] of [["districts",district],["wards",ward]]) {
      const matches=boundaries[layer].features.filter(({geometry:g})=>{
        const rings = g.type==="Polygon" ? g.coordinates : g.coordinates.flat();
        return rings.reduce((inside,ring)=>inside!==contains([x,y],ring),false);
      });
      assert.deepEqual(matches.map(f=>f.properties.number), number ? [number] : [], layer+" at "+x+","+y);
    }
  }
});

test("dated meeting changes persist through the affected day and calendars keep occurrence identity", () => {
  const base = { ...JSON.parse(fs.readFileSync(path.join(root, "src/content.json"))).meeting, guestSpeakers: [] };
  const override = { date: "2026-12-08", status: "canceled", message: "December meeting canceled due to weather.", confirmedBy: "Test fixture", updatedAt: "2026-12-07T18:00:00Z" };
  const canceled = { ...base, overrides: [override] };
  const meeting = nextMeeting(canceled, new Date("2026-12-09T05:59:00Z"));
  assert.equal(meeting.status, "canceled");
  assert.equal(meeting.date, "2026-12-08");
  assert.equal(nextMeeting(canceled, new Date("2026-12-09T06:00:00Z")).date, "2027-01-12");
  const single = meetingCalendar(meeting).replaceAll("\r\n ", "");
  assert.match(single, /STATUS:CANCELLED/);
  assert.match(single, /UID:gage-county-gop-meeting-2026-12-08@/);
  const series = meetingSeriesCalendar(canceled).replaceAll("\r\n ", "");
  assert.equal((series.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.match(series, /RECURRENCE-ID:20261209T010000Z/);
  assert.equal((series.match(/UID:gage-county-gop-second-tuesday@/g) || []).length, 2);
  const changed = { ...base, overrides: [{ ...override, status: "changed", venue: "Test venue", startHour: 18, time: "6 p.m." }] };
  assert.equal(nextMeeting(changed, new Date("2026-12-01T12:00:00Z")).dateTime, "2026-12-08T18:00:00-06:00");
  assert.match(meetingSeriesCalendar(changed), /LOCATION:Test venue/);
  const later = { ...base, overrides: [{ ...override, status: "rescheduled", newDate: "2027-01-05" }] };
  const rescheduled = nextMeeting(later, new Date("2026-12-20T12:00:00Z"));
  assert.equal(rescheduled.date, "2027-01-05");
  assert.equal(rescheduled.nominalDate, "2026-12-08");
  assert.match(meetingCalendar(rescheduled), /UID:gage-county-gop-meeting-2026-12-08@/);
  const movedBeyondNext = { ...base, overrides: [{ ...override, status: "rescheduled", newDate: "2027-02-20" }] };
  const beforeOriginal = new Date("2026-12-01T12:00:00Z");
  assert.equal(nextMeeting(movedBeyondNext, beforeOriginal).date, "2027-01-12");
  assert.equal(meetingNotice(movedBeyondNext, beforeOriginal).nominalDate, "2026-12-08");
  const earlier = { ...base, overrides: [{ ...override, status: "rescheduled", newDate: "2026-12-07" }] };
  const now = new Date("2026-12-08T18:00:00Z");
  assert.equal(nextMeeting(earlier, now).date, "2027-01-12");
  assert.equal(meetingNotice(earlier, now).date, "2026-12-07");
  assert.match(retainedMeetingText(nextMeeting(earlier, now), meetingNotice(earlier, now)), /December 8, 2026.*December 7, 2026/);
  assert.equal(meetingNotice(earlier, new Date("2026-12-09T06:00:00Z")).status, "scheduled");
});

test("meeting configuration rejects ambiguous overrides and resolves the actual rescheduled local hour", () => {
  const base = { ...JSON.parse(fs.readFileSync(path.join(root, "src/content.json"))).meeting, guestSpeakers: [] };
  const override = { date: "2027-03-09", status: "rescheduled", newDate: "2027-03-14", startHour: 1, time: "1 a.m.", message: "Test only", confirmedBy: "Test fixture", updatedAt: "2027-03-01T12:00:00Z" };
  assert.equal(nextMeeting({ ...base, overrides: [override] }, new Date("2027-03-10T12:00:00Z")).dateTime, "2027-03-14T01:00:00-06:00");
  assert.throws(() => nextMeeting({ ...base, overrides: [{ ...override, startHour: 2 }] }, new Date("2027-03-10T12:00:00Z")), /does not exist/);
  assert.equal(nextMeeting({ ...base, firstDate: "2030-01-08" }, new Date("2026-01-01T12:00:00Z")).date, "2030-01-08");
  for (const invalid of [
    { ...base, firstDate: "2026-12-07" },
    { ...base, firstDate: "2026-99-99" },
    { ...base, overrides: [override, override] },
    { ...base, overrides: [{ ...override, date: "2027-03-10" }] },
    { ...base, overrides: [{ ...override, status: "changed" }] },
    { ...base, overrides: [{ ...override, confirmedBy: "" }] },
    { ...base, overrides: [{ ...override, startHour: undefined }] },
  ]) assert.throws(() => validateMeetingConfig(invalid));
});

test("participation routes stay consistent and private intake administration stays out of public output", () => {
  const intake = JSON.parse(fs.readFileSync(path.join(root, "src/contact-intake.json")));
  assert.equal(intake.status, "ready");
  assert.match(intake.endpoint, /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/);
  for (const task of ["add", "update", "stop", "interest"]) assert.ok(read("updates.html").includes(`data-contact-open="${task}"`));
  for (const file of sitePages) {
    const html = fs.readFileSync(file, "utf8");
    const nav = html.match(/<nav class="desktop-nav"[^>]*>(.*?)<\/nav>/)[1];
    assert.deepEqual([...nav.matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1]), ["Meetings &amp; events", "Get involved", "About", "Government Guide", "Search", "Donate"]);
    assert.match(html, /data-meeting-strip/);
    const prefix = path.basename(file) === "404.html" ? notFoundBasePath : "./";
    assert.ok(html.includes(`href="${prefix}updates.html"`));
  }
  const home = read("index.html");
  const order = ['class="hero"', 'class="wrap section home-meeting"', 'class="quick-strip"', 'class="wrap section home-community"', 'class="stay-informed soft-section"', 'class="government-banner"', 'class="donate-band"'];
  const indexes = order.map((marker) => home.indexOf(marker));
  assert.ok(indexes.every((n, i) => n >= 0 && (!i || n > indexes[i - 1])));
  for (const file of files(dist).filter((f) => /\.(html|json|js|mjs)$/.test(f))) {
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), /1mXsRm-5JTbS1BAZtVwToSx1GjN00W6uWImOqW9YqNyA|1Qt1lBAURsxPkTxaxwsI-eQQTKgvP3JB8VT9fk2tpwXo|qa-test@example\.com|private contact register/i, file);
  }
  assert.match(read("updates.html"), /data-contact-dialog/);
  assert.doesNotMatch(read("updates.html"), /docs\.google\.com\/forms/);
  assert.match(read("updates.html"), /separate from voter registration/);
  assert.match(read("government.html"), /href="#directory">Contact directory/);
});


test("the leadership section shows the current officers and a decorative silhouette for missing photos", () => {
  const about = read("about.html");
  const cards = [...about.matchAll(/<article class="leader">([\s\S]*?)<\/article>/g)].map(match => match[1]);
  assert.equal(cards.length, content.leaders.length);
  assert.equal(content.leaders.find(person => person.role === "Secretary").name, "Patti Quattromani");
  for (const [index, person] of content.leaders.entries()) {
    const card = cards[index];
    assert.ok(card.includes(h(person.role)) && card.includes(h(person.name)));
    assert.equal(card.includes("<img "), Boolean(person.image));
    assert.equal(card.includes('class="leader-silhouette" aria-hidden="true"'), !person.image);
  }
  assert.doesNotMatch(about, /Lorrie Sierwalt|lorrie-sierwalt-headshot/);
});

test("guest speakers belong to one meeting and follow reschedules without leaking into the recurring series", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "src/content.json"))).meeting;
  const now = new Date("2026-12-01T12:00:00Z");
  const december = nextMeeting(config, now);
  assert.equal(guestSpeakerLabel(december), "Mike Hilgers");
  const january = nextMeeting(config, new Date("2026-12-09T06:00:00Z"));
  assert.equal(guestSpeakerLabel(january), "Haile McAnally and Senator Myron Dorn");
  assert.equal(january.updatedAt, config.guestSpeakers.find(s => s.name === "Senator Myron Dorn").updatedAt);
  assert.deepEqual(nextMeeting(config, new Date("2027-01-13T06:00:00Z")).guestSpeakers, []);
  const calendarSpeakers = /Guest speakers: Haile McAnally \(Communications Director of the Nebraska Republican Party\) and Senator Myron Dorn/;
  const local = { ...schedule, party: config };
  const januaryParty = upcoming(local, "2027-01-10", "party")[0].meetings[0];
  assert.match(renderAgenda(local, "2027-01-10", "party"), /Guest speakers · Haile McAnally and Senator Myron Dorn/);
  assert.match(localMeetingCalendar(january.date, januaryParty).replaceAll("\r\n ", ""), calendarSpeakers);
  const noSpeaker = nextMeeting({ ...config, guestSpeakers: [] }, now);
  const options = { h, meetingLink: () => "", allMeetingsLink: () => "", schedule: "" };
  const card = renderMeetingCard(january, options);
  assert.match(card, /data-meeting-status>Next meeting<\/p>\s*<div class="meeting-card">\s*<div class="meeting-date">/);
  assert.match(card, /<h3>County GOP meeting<\/h3>.*?data-meeting-city.*?data-meeting-speaker.*?Haile McAnally.*?Senator Myron Dorn.*?class="meeting-actions"/s);
  assert.match(renderMeetingCard(noSpeaker, options), /data-meeting-speaker hidden/);
  assert.match(renderMeetingStrip(noSpeaker, h), /data-meeting-strip-speaker hidden/);
  assert.doesNotMatch(renderMeetingCard(noSpeaker, options), /Mike Hilgers/);
  for (const file of ["index.html", "events.html", "contact.html"]) {
    const html = read(file);
    const speakers = currentMeeting.guestSpeakers;
    if (file !== "contact.html") for (const person of speakers) assert.ok(html.includes(`data-speaker-name>${h(person.name)}</strong>`));
    assert.ok(html.includes(`data-meeting-strip-speaker-name>${h(guestSpeakerLabel(currentMeeting))}</b>`));
    assert.equal(html.includes("data-meeting-strip-speaker hidden"), !speakers.length);
  }
  const change = { date: "2026-12-08", status: "rescheduled", newDate: "2026-12-10", message: "Test reschedule", confirmedBy: "Test", updatedAt: "2026-12-01T12:00:00Z" };
  assert.equal(nextMeeting({ ...config, overrides: [change] }, now).guestSpeakers[0].name, "Mike Hilgers");
  const canceled = { ...config, overrides: [{ ...change, status: "canceled", newDate: undefined }] };
  assert.deepEqual(nextMeeting(canceled, now).guestSpeakers, []);
  const revised = { ...change, date: january.date, newDate: "2027-01-14" };
  const janStart = new Date("2027-01-01T12:00:00Z");
  assert.deepEqual(nextMeeting({ ...config, overrides: [revised] }, janStart).guestSpeakers, january.guestSpeakers);
  const canceledJanuary = { ...config, overrides: [{ ...revised, status: "canceled", newDate: undefined }] };
  assert.doesNotMatch(meetingSeriesCalendar(canceledJanuary), /Haile McAnally|Myron Dorn/);
  assert.doesNotMatch(meetingSeriesCalendar(canceled), /Mike Hilgers/);
  assert.match(meetingCalendar(december).replaceAll("\r\n ", ""), /Guest speaker: Mike Hilgers \(Nebraska Attorney General\)/);
  assert.match(meetingCalendar(january).replaceAll("\r\n ", ""), calendarSpeakers);
  const events = read("calendar/gage-county-gop-meetings.ics").replaceAll("\r\n ", "").split("BEGIN:VEVENT").slice(1);
  assert.equal(events.length, new Set(config.guestSpeakers.map(person => person.date)).size + 1);
  assert.equal(events.filter(event => event.includes("RECURRENCE-ID:20270113T010000Z")).length, 1);
  assert.doesNotMatch(events[0], /Guest speaker/);
  assert.match(events.find((event) => event.includes("RECURRENCE-ID:20261209T010000Z")), /Guest speaker: Mike Hilgers \(Nebraska Attorney General\)/);
  assert.match(events.find((event) => event.includes("RECURRENCE-ID:20270113T010000Z")), calendarSpeakers);
  const speaker = config.guestSpeakers[0];
  for (const guestSpeakers of [[speaker, speaker], [{ ...speaker, date: "2026-12-09" }], [{ ...speaker, name: "" }]]) {
    assert.throws(() => validateMeetingConfig({ ...config, guestSpeakers }));
  }
});


test("only enabled social profiles appear in the footer and on Contact", () => {
  const active = content.socialLinks.filter(profile => profile.enabled);
  assert.ok(active.some(profile => profile.icon === "facebook-f"));
  for (const file of sitePages) {
    const html = fs.readFileSync(file, "utf8");
    const footer = html.split('<footer class="site-footer"')[1].split('</footer>')[0];
    const contact = path.basename(file) === "contact.html";
    assert.equal(footer.split('class="social-link"').length - 1, active.length, file);
    for (const {label, icon, url, enabled} of content.socialLinks) {
      assert.equal(html.split(`href="${h(url)}"`).length - 1, enabled ? (contact ? 2 : 1) : 0, file);
      if (!enabled) continue;
      assert.ok(footer.includes(`href="${h(url)}" aria-label="Gage County GOP ${h(label)}"`), file);
      assert.ok(footer.includes(`class="social-mark social-${icon}" aria-hidden="true"`), file);
      assert.ok(read("style.css").includes(`./assets/web/brand/${icon}.svg`), icon);
      assert.ok(read("assets/web/brand/" + icon + ".svg").includes("Font Awesome Free"), icon);
    }
  }
});

test("the footer links to the HTML sitemap and the XML sitemap lists it", () => {
  for (const file of sitePages) {
    const html = fs.readFileSync(file,"utf8");
    const name = path.basename(file);
    const footer = html.split('<nav aria-label="Footer navigation">')[1].split("</nav>")[0];
    const prefix = name === "404.html" ? notFoundBasePath : "./";
    const active = name === "sitemap.html" ? ' aria-current="page"' : "";
    assert.ok(footer.includes(`href="${prefix}sitemap.html"${active}>Sitemap</a>`), name);
  }
  assert.ok(read("sitemap.xml").includes(new URL("sitemap.html", content.publicBaseUrl).href));
});

test("the HTML sitemap covers the public pages and links to unique public destinations", () => {
  const body = read("sitemap.html").split('<main id="main">')[1].split("</main>")[0];
  const destinations = [...body.matchAll(/href="(?!#)([^"]+)"/g)].map(match => match[1]);
  const links = new Set(destinations);
  assert.equal(links.size, destinations.length);
  const labels = [...body.matchAll(/<a href="\.\/[^"]*">([^<]+)/g)].map(match => match[1].trim());
  assert.equal(new Set(labels).size, destinations.length);
  const pages = sitePages.map(file => path.basename(file) === "index.html" ? "./" : "./" + path.basename(file))
    .filter(file => !["./404.html", "./sitemap.html"].includes(file));
  assert.deepEqual(new Set(destinations.map(href => href.split("#")[0])), new Set([...pages, "./vote-2026/"]));
  for (const page of pages) assert.ok(links.has(page), page);
  for (const dest of ["events.html#local-meetings", "#donate", "about.html#leadership",
    "government.html#government-map", "government.html#directory", "updates.html#interest", "committees.html#party-organization"])
    assert.ok(links.has("./" + dest), dest);
  assert.doesNotMatch(body, /run-for-office|local-boards|county-map\/|data-meeting-config|reviewOnly/);
});

test("new document topics, teams, policies and government sections stay discoverable", () => {
  const body = read("sitemap.html").split('<main id="main">')[1].split("</main>")[0];
  const required = {
    "committees.html": /<(?:article|div class="party-answer") id="([^"]+)"/g,
    "constitution.html": /id="(article-[iv]+|source-pages)"/g,
    "platform.html": /id="(topic-\d+)"/g,
    "government.html": /id="((?:community-|supervisor-district-|beatrice-ward-)[a-z0-9-]+)"|class="(?:gov-office|gov-service|official-row)" id="([^"]+)"/g,
    "privacy.html": /<section id="([^"]+)"/g,
    "accessibility.html": /<section id="([^"]+)"/g,
    "terms.html": /<section id="([^"]+)"/g,
  };
  for (const [file, pattern] of Object.entries(required)) {
    const matches = [...read(file).split('<main id="main">')[1].split("</main>")[0].matchAll(pattern)];
    assert.ok(matches.length, file);
    for (const [, id, office] of matches) {
      const href = "./" + file + "#" + (id || office);
      assert.ok(body.includes(`href="${href}"`), href);
    }
  }
});

test("production discovery uses the official host and excludes historical/utility routes", () => {
  for (const file of sitePages.filter(file => !file.endsWith("404.html"))) {
    const html = fs.readFileSync(file, "utf8");
    const expected = new URL(path.basename(file) === "index.html" ? "" : path.basename(file), content.publicBaseUrl).href;
    assert.ok(html.includes(`<link rel="canonical" href="${expected}">`));
    assert.ok(html.includes(`<meta property="og:url" content="${expected}">`));
    if (content.searchIndexing) assert.doesNotMatch(html, /name="robots" content="noindex/);
  }
  assert.match(read("404.html"), /name="robots" content="noindex, follow"/);
  assert.match(read("vote-2026/index.html"), /name="robots" content="noindex, follow"/);
  const sitemap = read("sitemap.xml");
  assert.ok(sitemap.includes(new URL("events.html", content.publicBaseUrl).href));
  assert.doesNotMatch(sitemap, /404.html|vote-2026|archive|county-map/);
  assert.ok(read("robots.txt").includes(new URL("sitemap.xml", content.publicBaseUrl).href));
});
test("preserve meeting downloads and the former voter card URL", () => {
  const dates = Array.from(meetingsThrough(content.meeting, "2027-02-09"), meeting => meeting.date);
  assert.deepEqual(dates.slice(0, 3), ["2026-12-08", "2027-01-12", "2027-02-09"]);
  const december = read("calendar/gage-county-gop-meeting-2026-12-08.ics").replaceAll("\r\n ", "");
  assert.match(december, /DTSTART:20261209T010000Z/);
  assert.match(december, /Nebraska Attorney General Mike Hilgers/);
  assert.match(read("voter-card/index.html"), /content="0;url=\.\.\/vote-2026\/"/);
  for (const file of [...sitePages, ...legacyFiles]) {
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), /href="(?:\.\.?\/|\/)index\.html[#"]/);
  }
});

test("old public addresses lead directly to existing destinations", () => {
  for (const [slug, route] of Object.entries(legacyRoutes)) {
    const html = read(`${slug}/index.html`);
    assert.ok(html.includes(`href="../${route.target}"`));
    assert.match(html, /name="robots" content="noindex, follow"/);
    assert.ok(html.includes(`http-equiv="refresh" content="0;url=../${route.target}"`), slug);
    const [file, anchor] = route.target.split("#");
    if (anchor) assert.ok(read(file || "index.html").includes(`id="${anchor}"`), slug);
  }
});

const schedule = {...JSON.parse(fs.readFileSync(path.join(root, "vendor/gage-calendar.json"))), party: {...content.meeting, firstDate:"2026-12-08", overrides:[], guestSpeakers:[{date:"2027-01-12", name:"Test speaker", title:"Test title", confirmedBy:"Fixture", updatedAt:"2026-12-01T12:00:00Z"}]}};

test("local meetings appear only between the party meeting and the events gallery", () => {
  const page = read("events.html");
  assert.doesNotMatch(page, /A place at the table/);
  const list = page.indexOf('id="local-meetings"');
  assert.ok(page.indexOf('id="meeting"') < list && list < page.indexOf('id="gallery"'));
  assert.match(page, /Check the official schedule before attending/);
  assert.match(page, /data-series="party"/);
  assert.doesNotMatch(page.split('id="local-agenda"')[1].split('class="civic-footer"')[0], /<a |view agenda|check agenda/i);
  for (const file of sitePages) {
    if (path.basename(file)!=="events.html") assert.doesNotMatch(fs.readFileSync(file,"utf8"), /(?:id="(?:local-meetings|local-agenda)"|(?:src|href)="[.]\/local-meetings\.(?:css|mjs))/);
  }
});

test("the seven-day window rolls over at Central midnight and skips empty days", () => {
  assert.equal(centralDay(new Date("2026-12-23T05:59:59Z")), "2026-12-22");
  assert.equal(centralDay(new Date("2026-12-23T06:00:00Z")), "2026-12-23");
  assert.equal(centralDay(new Date("2027-07-12T05:00:00Z")), "2027-07-12");
  const days = upcoming(schedule, "2026-12-22");
  assert.deepEqual(days.slice(0,3).map(day=>day.date), ["2026-12-23","2026-12-28","2027-01-04"]);
  assert.ok(days.every((d,i)=>d.meetings.length && (!i || d.date>days[i-1].date)));
  const first = renderAgenda(schedule, "2026-12-22").split("Later meetings")[0];
  assert.match(first, /2026-12-28/);
  assert.doesNotMatch(first, /2027-01-04/);
  assert.match(renderAgenda(schedule,"2026-12-29","school"), /No meetings listed for these seven days/);
});

test("county board meetings follow their own anchors and quarterly exceptions", () => {
  const days = upcoming(schedule, "2026-12-21", "county");
  const at = key => days.find(d=>d.date===key)?.meetings.map(m=>[m.id,m.time]);
  assert.deepEqual(at("2026-12-21"), [["gage-board-committees","07:00"]]);
  for (const date of ["2026-12-23","2027-01-06","2027-01-20","2027-03-17"])
    assert.deepEqual(at(date), [["gage-boe","08:30"],["gage-bos","08:45"]]);
  for (const date of ["2027-01-15","2027-02-12","2027-03-01","2027-03-15"])
    assert.deepEqual(at(date), [["gage-board-committees","07:00"]]);
  assert.equal(at("2027-01-18"), undefined);
  assert.equal(at("2027-02-15"), undefined);
  assert.equal(upcoming(schedule,"2027-01-15","county")[0].meetings[0].note,"Moved from Jan 18");
  const custom = structuredClone(schedule);
  custom.notices.push({series:["gage-planning"],dates:["2027-01-14"],source:"countyPlanning"});
  custom.exceptions.push({id:"gage-bos",date:"2027-01-20",canceled:true,source:"quarter"});
  const revised = upcoming(custom,"2027-01-14","county");
  assert.equal(revised[0].meetings[0].id,"gage-planning");
  assert.equal(revised.find(d=>d.date==="2027-01-20").meetings.length,1);
});

test("the January county planning notice is a single meeting at 7 p.m. Central", () => {
  const dates = upcoming(schedule, "2027-01-01", "county").flatMap(day =>
    day.meetings.filter(m => m.id === "gage-planning" && day.date.startsWith("2027-01")).map(m => [day.date, m])
  );
  assert.equal(dates.length, 1);
  const [[date, meeting]] = dates;
  assert.deepEqual([date, meeting.time, meeting.note], ["2027-01-21", "19:00", ""]);
  assert.match(localMeetingCalendar(date, meeting), /DTSTART:20270122T010000Z/);
  assert.doesNotMatch(renderAgenda(schedule, date, "city"), /data-series="gage-planning"/);
});

test("city and school schedules use Monday positions, party entries follow the existing card", () => {
  const city = upcoming(schedule, "2027-01-01", "city");
  assert.deepEqual(city.filter(day=>day.meetings.some(m=>m.id==="beatrice-council")).slice(0,3).map(day=>day.date), ["2027-01-04","2027-01-18","2027-02-01"]);
  assert.deepEqual(city[0].meetings.map(m=>m.time), ["17:00","18:00"]);
  const schools = upcoming(schedule, "2027-01-01","school");
  assert.deepEqual(schools.slice(0,2).map(d=>[d.date,d.meetings[0].time]), [["2027-01-11","18:00"],["2027-01-25","17:30"]]);
  const party = upcoming(schedule,"2026-12-22","party");
  assert.equal(party[0].date, "2027-01-12");
  assert.equal(party[0].meetings[0].speaker,"Test speaker");
  assert.equal(party[1].meetings[0].speaker,undefined);
  assert.equal(party[0].meetings[0].time,"19:00");
  assert.ok(party.every(d=>d.meetings.length===1 && d.meetings[0].id==="party"));
});


test("downtown study appears once with its full time range and location", () => {
  const events = upcoming(schedule, "2027-01-01", "city").flatMap(d => d.meetings.map(m=>({...m,date:d.date}))).filter(m=>m.id === "beatrice-downtown-study");
  assert.equal(events.length,1);
  assert.equal(events[0].date,"2027-01-19");
  assert.equal(events[0].time,"16:00");
  assert.equal(events[0].endTime,"18:00");
  assert.match(events[0].venue,/Carnegie Building, 218 N. 5th St., Beatrice, NE 68310/);
  assert.match(renderAgenda(schedule,"2027-01-19","city"),/4 p.m. to 6 p.m./);
});


test("individual calendar exports preserve dates, DST, known end times, and party identity", () => {
  const meeting = {id:"sample",title:"Public meeting",time:"08:30",venue:"Town Hall"};
  const winter = localMeetingCalendar("2027-01-19",meeting);
  const summer = localMeetingCalendar("2027-07-19",meeting);
  assert.match(winter,/DTSTART:20270119T143000Z/);
  assert.match(summer,/DTSTART:20270719T133000Z/);
  assert.doesNotMatch(winter,/DTEND|RRULE|DURATION/);
  assert.equal(winter.match(/BEGIN:VEVENT/g).length,1);
  const downtown = upcoming(schedule,"2027-01-19","city")[0].meetings[0];
  const file = localMeetingCalendar("2027-01-19",downtown);
  assert.match(file,/DTSTART:20270119T220000Z/);
  assert.match(file,/DTEND:20270120T000000Z/);
  const moved = upcoming(schedule,"2027-01-15","county")[0].meetings[0];
  const movedFile = localMeetingCalendar("2027-01-15",moved);
  assert.match(movedFile,/UID:gage-board-committees-2027-01-18@gagecountygop.org/);
  assert.match(movedFile,/DTSTART:20270115T130000Z/);
  const party = upcoming(schedule,"2027-01-12","party")[0].meetings[0];
  assert.equal(localMeetingCalendar("2027-01-12",party),meetingCalendar(party.partyMeeting,party.partyMeeting.updatedAt));
});

test("calendar text escapes punctuation and folds long UTF-8 lines", () => {
  const title = "Town, meeting; " + "é".repeat(120) + "\\agenda\nSecond line";
  const file = localMeetingCalendar("2027-01-19",{id:"sample",title,time:"16:00",venue:"Hall"});
  for (const line of file.split("\r\n")) assert.ok(Buffer.byteLength(line)<=75);
  const unfolded = file.replace(/\r\n /g,"");
  assert.ok(unfolded.includes("SUMMARY:Town\\, meeting\\; "));
  assert.ok(unfolded.includes("\\\\agenda\\nSecond line"));
  assert.ok(file.endsWith("END:VCALENDAR\r\n"));
});

checkSearch(read, false);
checkDiscovery(read, false);

test("history, photo captions and the state constitution are available from public pages", () => {
  const about = read("about.html");
  for (const entry of content.history) assert.ok(about.includes(`id="history-${entry.year}"`));
  assert.match(about, /October 7 meeting[^]*Mary Jane Truemper/);
  assert.ok(about.includes('href="./events.html#gallery"'));
  const events = read("events.html");
  assert.ok(events.includes('href="./about.html#history"'));
  assert.equal(Object.keys(content.gallery).length, 16);
  for (const caption of Object.values(content.gallery)) assert.ok(events.includes(`<figcaption>${h(caption)}</figcaption>`));
  const resources = read("resources.html");
  const {pdf, page, amended} = content.stateParty.constitution;
  assert.ok(resources.includes(amended));
  for (const url of [pdf, page]) assert.ok(resources.includes(`href="${url}" target="_blank"`));
});
