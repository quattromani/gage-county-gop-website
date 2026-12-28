import { arrowIcon, searchIcon } from "./link-icons.mjs";

export function renderSitemap(groups, h) {
  const list = ({label, href, links}) => `<div class="sitemap-list">
    <h3><a href="${h(href)}">${h(label)} ${arrowIcon("right")}</a></h3>
    <ul>${links.map(item => `<li><a href="${h(item.href)}">${h(item.label)}</a></li>`).join("")}</ul>
  </div>`;
  return `<div class="wrap sitemap">
    <p class="eyebrow"><span class="red-line"></span>Search and sitemap</p>
    <h1>Find what you’re looking for.</h1>
    ${renderSearch()}
    <div class="sitemap-heading">
      <h2 id="explore">Explore the site</h2>
      <nav aria-label="Sitemap sections">${groups.map(({id,label}) =>
        `<a href="#${h(id)}">${h(label)} ${arrowIcon("down")}</a>`).join("")}</nav>
    </div>
    ${groups.map(({id,label,sections}, index) => `<section id="${h(id)}" aria-labelledby="${h(id)}-heading">
      <div class="sitemap-divider">
        <h2 class="eyebrow" id="${h(id)}-heading"><span class="red-line"></span>${h(label)}</h2>
        ${index ? `<a href="#top" aria-label="Back to top">Top ${arrowIcon("up")}</a>` : ""}
      </div>
      <div class="sitemap-grid">${sections.map(list).join("")}</div>
    </section>`).join("")}
  </div>`;
}

export function renderSearch() {
  return `<div class="site-search" role="search" hidden>
      <div class="query-field">
        ${searchIcon()}
        <input type="search" id="site-query" aria-label="Search the site" autocomplete="off" spellcheck="false" maxlength="120"
          placeholder="Search by name, office, or topic" aria-describedby="search-help" aria-controls="search-results">
        <button type="button" id="clear-query" aria-label="Clear search" hidden>×</button>
      </div>
      <p id="search-help">Try “property taxes,” “Pillen,” or “legislature.” Results appear as you type.</p>
      <p role="status" id="search-status"></p>
      <section id="search-results" aria-label="Search results" hidden>
        <ol></ol>
        <button type="button" class="text-link" hidden>Show more results</button>
      </section>
    </div>`;
}

export function renderMissingPage(h, governmentTitle) {
  const links = [
    ["government.html", governmentTitle], ["events.html", "Meetings & events"],
    ["committees.html", "Get involved"], ["sitemap.html#explore", "Sitemap"], ["index.html", "Homepage"]
  ];
  return `<div class="wrap sitemap recovery">
    <p class="eyebrow"><span class="red-line"></span>404 · Page not found</p>
    <h1>We couldn’t find that page.</h1>
    <p class="lead">The page may have moved, or the link may be out of date.</p>
    ${renderSearch()}
    <nav class="recovery-links" aria-label="Helpful links">
      ${links.map(([url,label]) => `<a href="./${url}">${h(label)} ${arrowIcon("right")}</a>`).join("")}
    </nav>
  </div>`;
}
