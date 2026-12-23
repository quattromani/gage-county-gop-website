import { arrowIcon } from "./link-icons.mjs";

export function renderSitemap(groups, h) {
  const list = ({label, href, links}) => `<div class="sitemap-list">
    <h3><a href="${h(href)}">${h(label)} ${arrowIcon("right")}</a></h3>
    <ul>${links.map(item => `<li><a href="${h(item.href)}">${h(item.label)}</a></li>`).join("")}</ul>
  </div>`;
  return `<div class="wrap sitemap">
    <div class="sitemap-heading">
      <h1>Sitemap</h1>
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
