import { arrowIcon, searchIcon } from "./link-icons.mjs";
export function renderSiteShell({ file, title, body, description, content, governmentTitle, asset, assetVersion, brandVersion, h, meetingStrip, contactForm }) {
  const markUrl = `${asset(content.brand.markAsset)}?v=${brandVersion}`;
  const brand = `<img class="brand-icon brand-mark" src="${markUrl}" width="46" height="52" alt="" aria-hidden="true"><span class="brand-wordmark"><span class="brand-county">GAGE COUNTY</span><b><span class="brand-party-text">REPUBLICAN PARTY</span></b></span>`;
  const governmentLink = ["government.html", governmentTitle];
  const nav = [["events.html", "Meetings & events"], ["committees.html", "Get involved"], ["about.html", "About"], governmentLink, ["sitemap.html", "Search"], ["index.html#donate", "Donate"]];
  const referencePages = new Set(["constitution.html", "platform.html", "endorsements.html"]);
  const link = ([url, label]) => `<a${file === url ? ' aria-current="page"' : ""} href="./${url}">${url === "sitemap.html" ? searchIcon(15) : ""}${h(label)}</a>`;
  const breadcrumb = referencePages.has(file) ? `<nav class="wrap breadcrumbs" aria-label="Breadcrumb"><a href="./resources.html">Resources</a><span aria-hidden="true">/</span><span aria-current="page">${h(title)}</span></nav>` : "";
  const socialLinks = content.socialLinks.map(({ label, icon, url }) =>
    `<a class="social-link" href="${h(url)}" aria-label="Gage County GOP ${h(label)}" title="${h(label)}"><span class="social-mark social-${h(icon)}" aria-hidden="true"></span></a>`
  ).join("");
  const footerLinks = [["resources.html", "Resources"], ["contact.html", "Contact"], ["sitemap.html", "Sitemap"], ["privacy.html", "Privacy"], ["terms.html", "Terms of use"], ["accessibility.html", "Accessibility"]];
  const canonicalUrl = new URL(file === "index.html" ? "" : file, content.publicBaseUrl).href;
  const discovery = file === "404.html" ? '<meta name="robots" content="noindex, follow">' : `${content.searchIndexing ? "" : '<meta name="robots" content="noindex, nofollow">'}<link rel="canonical" href="${h(canonicalUrl)}"><meta property="og:url" content="${h(canonicalUrl)}">`;
  const desc = description || "Attend a meeting, find ways to help, and stay informed with the Gage County Republican Party.";
  return `<!doctype html><html lang="en" data-palette="${h(content.brand.palette || "original")}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${discovery}<title>${h(title)} | Gage County GOP</title><meta name="description" content="${h(desc)}"><meta name="theme-color" content="${content.brand.palette === "logo-blue" ? "#3a4b5f" : "#142d36"}"><meta property="og:title" content="${h(title)} | Gage County GOP"><meta property="og:description" content="${h(desc)}"><meta property="og:image" content="${h(new URL(asset("gage-county-courthouse-memorial-day-2012"), content.publicBaseUrl).href)}"><link rel="icon" href="./favicon.svg?v=${brandVersion}" type="image/svg+xml"><link rel="stylesheet" href="./style.css?v=${assetVersion("style.css")}">${file === "events.html" ? `<link rel="stylesheet" href="./local-meetings.css?v=${assetVersion("local-meetings.css")}">` : ""}${file === "government.html" ? '<link rel="stylesheet" href="./county-map/address-search.css">' : ""}<script src="./site.js?v=${assetVersion("site.js")}" defer></script><script type="module" src="./contact-form.js?v=${assetVersion("contact-form.js")}" defer></script></head>
<body id="top" data-meeting-config="${h(JSON.stringify(content.meeting))}" data-meeting-script-version="${assetVersion("meeting.mjs")}"><a class="skip" href="#main">Skip to content</a>
<div class="location-bar" role="region" aria-label="County and meeting updates">Gage County, Nebraska<a class="updates-utility" href="./updates.html">Meeting updates ${arrowIcon("up-right")}</a></div>
<header class="site-header"><a class="brand" href="./index.html" aria-label="Gage County GOP home">${brand}</a><details class="mobile-nav"><summary>Menu <span class="menu-icon" aria-hidden="true"><i></i><i></i><i></i></span></summary><nav aria-label="Mobile navigation"><a href="./index.html"${file === "index.html" ? ' aria-current="page"' : ""}>Home</a>${nav.map(link).join("")}<a href="./updates.html"${file === "updates.html" ? ' aria-current="page"' : ""}>Meeting updates</a></nav></details><nav class="desktop-nav" aria-label="Main navigation">${nav.map(link).join("")}</nav><img class="header-flag" src="${asset("united-states-flag")}" alt="Flag of the United States" width="70" height="37" decoding="async"></header>
${file === "government.html" ? "" : meetingStrip}<main id="main">${breadcrumb}${body}<div class="wrap page-return"><a href="#top">Back to top ${arrowIcon("up")}</a></div></main>${file === "government.html" ? meetingStrip : ""}
<footer class="site-footer" id="footer"><div class="footer-top"><a class="brand" href="./index.html">${brand}</a><p>Gage County, Nebraska.<br>Meet. Take part. Stay informed.</p><div class="footer-contact">
  <div class="footer-channels">
    <a class="footer-email" href="mailto:${h(content.email)}">Email the county party ${arrowIcon("up-right")}</a>
    ${socialLinks ? `<div class="footer-social">${socialLinks}</div>` : ""}
  </div>
  <a class="footer-state-party" href="${h(content.stateParty.url)}">${h(content.stateParty.name)} ${arrowIcon("up-right")}</a>
</div></div><div class="footer-bottom"><span>Paid for by the Gage County GOP</span><nav aria-label="Footer navigation">${footerLinks.map(([url,label]) => `<a href="./${url}"${file === url ? ' aria-current="page"' : ""}>${h(label)}</a>`).join("")}</nav></div></footer>${contactForm}</body></html>`;
}
