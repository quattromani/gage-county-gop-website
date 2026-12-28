import { meetingEvent } from "../../src/meeting.mjs";

export function preparePages(pages, metadata, policies, content, assets) {
  // Keep the latest editorial change even after a featured meeting rolls off.
  const schedule = content.meeting;
  const meetingDate = [schedule.calendarUpdatedAt, ...(schedule.guestSpeakers || []).map(s => s.updatedAt),
    ...(schedule.overrides || []).map(o => o.updatedAt)].filter(Boolean).map(date => date.slice(0,10)).sort().at(-1);
  const result = new Map();
  const titles = new Set(), descriptions = new Set();
  for (const [file] of pages) {
    const { title, description, modified, image, type = "WebPage" } = metadata[file] || {};
    for (const [field, value, used] of [["title",title,titles],["description",description,descriptions]]) {
      const key = value?.trim().toLowerCase().replace(/\s+/g, " ");
      if (!key || used.has(key)) throw Error(file + " needs a unique " + field);
      used.add(key);
    }
    const photo = assets.get(image);
    if (!photo?.alt || !photo.width || !photo.height || photo.webPath.includes("/archive/"))
      throw Error("Invalid sharing image for " + file);
    const policy = policies[file.replace(/\.html$/, "")];
    let date = policy ? policy.updated || policies.updated : modified;
    if (["index.html","events.html"].includes(file) && meetingDate > date)
      date = meetingDate;
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date ||
        date > new Date().toISOString().slice(0,10)) throw Error("Invalid content date for " + file);
    const url = new URL(file === "index.html" ? "" : file, content.publicBaseUrl).href;
    result.set(file, { file, title, description, date, type, url, photo });
  }
  if (result.size !== Object.keys(metadata).length) throw Error("Page metadata and site pages differ");
  return result;
}

function jsonScript(value, attribute = "") {
  return `<script type="application/ld+json"${attribute}>${JSON.stringify(value).replaceAll("<", "\\u003c")}</script>`;
}

export function discoveryTags(page, content, logo, meeting, h, preview) {
  if (!page) return `<title>Page not found | Gage County GOP</title>
    <meta name="description" content="Search the Gage County GOP website or choose a link to find meetings, local government contacts and ways to get involved.">
    <meta name="robots" content="noindex, follow">`;
  const { file, title, description, url, date, photo, type } = page;
  const base = content.publicBaseUrl;
  const image = new URL(photo.webPath, base).href;
  const party = { "@id": base + "#organization" };
  const site = { "@id": base + "#website" };
  const graph = [
    { ...party, "@type": "Organization", name: content.name, alternateName: "Gage County GOP",
      url: base, logo: new URL(logo, base).href, email: content.email,
      sameAs: content.socialLinks.map(item => item.url) },
    { ...site, "@type": "WebSite", name: content.name, url: base, publisher: party, inLanguage: "en-US" },
    { "@type": type, "@id": url + "#webpage", name: title, description, url, dateModified: date,
      inLanguage: "en-US", image, isPartOf: site, publisher: party,
      ...(["about.html", "contact.html"].includes(file) ? { about: party } : {}) }
  ];
  const tags = {
    "og:type": "website", "og:site_name": content.name, "og:locale": "en_US", "og:url": url,
    "og:title": title, "og:description": description, "og:image": image, "og:image:type": "image/webp",
    "og:image:width": photo.width, "og:image:height": photo.height, "og:image:alt": photo.alt,
    "twitter:card": "summary_large_image", "twitter:title": title, "twitter:description": description,
    "twitter:image": image, "twitter:image:alt": photo.alt
  };
  return [
    `<title>${h(title)}</title><meta name="description" content="${h(description)}">`,
    preview || !content.searchIndexing ? '<meta name="robots" content="noindex, nofollow">' : "",
    `<link rel="canonical" href="${h(url)}">`,
    ...Object.entries(tags).map(([key,value]) =>
      `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${h(value)}">`),
    jsonScript({ "@context": "https://schema.org", "@graph": graph }),
    file === "events.html" ? jsonScript(meetingEvent(meeting, url, party["@id"]), ' id="meeting-event"') : ""
  ].join("\n");
}
