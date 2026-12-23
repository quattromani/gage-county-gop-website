import { arrowIcon } from "./link-icons.mjs";

export function renderPartyGuide(guide, constitution, government, email, h) {
  const destinations = {
    clerk: government.sources.clerk.url,
    convention: "mailto:" + email + "?subject=County%20convention",
    district: "./government.html#government-map",
    leadership: "./about.html#leadership",
  };
  function articleLink(id) {
    const article = constitution.articles.find(item => item.id === id);
    if (!article) throw Error("Missing constitution reference " + id);
    const label = article.heading.split(" – ")[0].replace("ARTICLE", "Article");
    return `<a href="./constitution.html#${h(id)}">${h(label)}</a>`;
  }
  function topicRow(topic) {
    const href = destinations[topic.destination];
    if (!href) throw Error("Unknown participation link " + topic.destination);
    const paragraphs = topic.points.map(([question, answer]) =>
      `<dt>${h(question)}</dt><dd>${h(answer)}</dd>`).join("");
    return `<details>
      <summary>${h(topic.title)}</summary>
      <div class="party-answer" id="${h(topic.id)}">
        <dl>${paragraphs}</dl>
        <a class="text-link" href="${h(href)}">${h(topic.action)} ${arrowIcon(href.startsWith("./") ? "right" : "up-right")}</a>
        <p class="party-sources">Party constitution ${topic.articles.map(articleLink).join(" ")}</p>
      </div>
    </details>`;
  }
  return `<section class="wrap section" aria-labelledby="party-guide-heading">
    <div class="prose-grid party-guide" id="party-organization">
      <div>
        <p class="eyebrow"><span class="red-line"></span>Party organization</p>
        <h2 id="party-guide-heading">${h(guide.title)}</h2>
        <p>${h(guide.intro)}</p>
        <a class="text-link" href="./constitution.html">Read the party constitution ${arrowIcon("right")}</a>
      </div>
      <div class="disclosures">${guide.topics.map(topicRow).join("")}</div>
    </div>
  </section>`;
}
