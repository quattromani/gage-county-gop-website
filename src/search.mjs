// The build appends a call with the public records for this version of the site.
const normalize = text => text.replace(/\bU\.S\./gi, "US").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/['’]s\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const aliases = new Map(Object.entries({
  taxes: "tax", taxing: "tax", valuation: "assessment", valuations: "assessment",
  gov: "governor", sen: "senator", rep: "representative", gop: "republican",
  negop: "nebraska republican", ne: "nebraska", us: "united states",
  licence: "license", licenses: "license", running: "run", meetings: "meeting",
  candidates: "candidate", elections: "election", schools: "school", boards: "board",
  legislatures: "legislature", legislators: "legislator", registrations: "registration",
  volunteers: "volunteer", volunteering: "volunteer", offices: "office", bills: "bill"
}));
const words = text => normalize(text).split(" ").flatMap(word => (aliases.get(word) || word).split(" ")).filter(Boolean);
const ignored = new Set(["a","an","the","my","for","of","to","in","do","i","and","is","how","where","can"]);

// Allow a single insertion, deletion, substitution or transposition on longer words.
function near(a, b) {
  if (a.length < 5 || !/^[a-z]+$/.test(a) || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < Math.min(a.length,b.length) && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.length > b.length
    ? a.slice(i+1) === b.slice(i) : b.slice(i+1) === a.slice(i);
  return a.slice(i+1) === b.slice(i+1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2));
}

function excerpt(record, terms) {
  let best = "", score = -1;
  for (const line of [...record.lines, ...(record.references || [])]) {
    if (normalize(line) === normalize(record.title)) continue;
    const tokens = words(line);
    const hits = terms.filter(term => tokens.some(word => word.startsWith(term)));
    const direct = hits.some(term => tokens.includes(term));
    const name = record.keywords.some(key => key.length > 3 && line.includes(key));
    const value = hits.length * 5 + Number(direct) * 2 + Number(line.length >= 35)
      + Number(/[.!?]$/.test(line)) + Number(name && hits.length > 0) * 2;
    if (value <= score) continue;
    score = value;
    const match = line.toLowerCase().indexOf(hits[0] || "");
    const start = match > 110 ? line.lastIndexOf(" ", match - 35) + 1 : 0;
    best = (start ? "…" : "") + line.slice(start, start+155);
    if (line.length > start+155) best = best.replace(/\s+\S*$/, "") + "…";
  }
  return best;
}

export function createSearch(records) {
  const vocabulary = new Set();
  const prepared = records.map(record => {
    // Match names and tasks ahead of incidental prose. Context can narrow a
    // result, but searching a page title should not list all its children.
    const fields = [
      [record.title, 60], [record.keywords.join(" "), 42],
      [record.lines.join(" "), record.board ? 36 : 24],
      [record.context, 8], [(record.references || []).join(" "), 4]
    ];
    const tokens = new Map();
    fields.forEach(([field, weight]) => {
      for (const word of words(field)) {
        vocabulary.add(word);
        if (!tokens.has(word)) tokens.set(word, weight);
      }
    });
    return {record, tokens, title:normalize(record.title), phrases:record.keywords.map(normalize), lines:record.lines.map(normalize)};
  });
  return query => {
    const phrase = normalize(query);
    if (phrase.length < 2) return [];
    const terms = [...new Set(words(query).filter(word => !ignored.has(word)))];
    if (!terms.length) return [];
    const choices = terms.map(term => {
      const candidates = [], fuzzy = [];
      for (const word of vocabulary) {
        if (term === word) candidates.push([word, 1]);
        else if (term.length >= 2 && word.startsWith(term) && !/^\d+$/.test(term)) candidates.push([word, .72]);
        else if (term.length >= 5 && near(term, word)) fuzzy.push([word, .32]);
      }
      return candidates.length ? candidates : fuzzy;
    });
    const results = [];
    for (const {record, tokens, title, phrases, lines} of prepared) {
      let score = 0, substantive = false;
      for (const options of choices) {
        let weight = 0;
        for (const [word, factor] of options) {
          const base = tokens.get(word) || 0;
          if (base > 8) substantive = true;
          weight = Math.max(weight, base * factor);
        }
        if (!weight) { score = 0; break; }
        score += weight;
      }
      if (!score || !substantive) continue;
      if (title === phrase) score += 150;
      else if (title.startsWith(phrase)) score += 32;
      if (phrases.includes(phrase)) score += 45;
      if (record.href === "./index.html") score *= .8;
      if (lines.some(line => line.includes(phrase))) score += 10;
      if (record.historical && !terms.includes("2026")) score *= .55;
      results.push({record, score});
    }
    return results.sort((a,b) => b.score - a.score).map(({record}) => record);
  };
}

function mountSearch(records) {
  const search = createSearch(records);
  const root = document.querySelector(".site-search");
  const input = root.querySelector("input");
  const clear = root.querySelector("#clear-query");
  const region = root.querySelector("#search-results");
  const list = region.querySelector("ol");
  const more = region.querySelector("button");
  const status = root.querySelector("[role=status]");
  let matches = [], timer;
  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }
  function appendBatch(focus = false) {
    const start = list.children.length;
    for (const record of matches.slice(start, start + 5)) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      // A missing page may be several directories below the site root.
      link.href = new URL(record.href, import.meta.url).href;
      const context = record.historical ? "Historical · 2026 voter card" : record.context;
      link.append(element("strong", record.title), element("small", context));
      const summary = excerpt(record, words(input.value).filter(word => !ignored.has(word)));
      if (summary) link.append(element("span", summary));
      item.append(link);
      list.append(item);
    }
    more.hidden = list.children.length >= matches.length;
    status.textContent = matches.length ? (more.hidden
      ? matches.length + (matches.length === 1 ? " result" : " results")
      : "Showing " + list.children.length + " of " + matches.length + " results")
      : "No matches. Try another name or topic, or use the links below.";
    if (focus) list.children[start].firstChild.focus();
  }
  function update() {
    clearTimeout(timer);
    timer = null;
    list.replaceChildren();
    region.hidden = true;
    clear.hidden = !input.value;
    status.textContent = "";
    if (normalize(input.value).length < 2) {
      if (input.value.trim()) status.textContent = "Enter at least two letters or numbers.";
      return;
    }
    matches = search(input.value);
    region.hidden = !matches.length;
    appendBatch();
  }
  function reset() {
    input.value = "";
    update();
    input.focus();
  }
  input.addEventListener("input", () => {
    clearTimeout(timer);
    clear.hidden = !input.value;
    if (!input.value) update();
    else {
      region.hidden = true;
      status.textContent = "";
      timer = setTimeout(update, 100);
    }
  });
  clear.addEventListener("click", reset);
  more.addEventListener("click", () => appendBatch(true));
  root.addEventListener("keydown", event => {
    if (event.isComposing) return;
    const atInput = event.target === input;
    if (event.key === "Escape") { event.preventDefault(); reset(); return; }
    if (atInput && ["ArrowDown","Enter"].includes(event.key)) {
      event.preventDefault();
      if (timer) update();
      list.querySelector("a")?.focus();
    } else if (event.target.matches("li a") && ["ArrowUp","ArrowDown"].includes(event.key)) {
      event.preventDefault();
      const row = event.target.parentElement;
      if (event.key === "ArrowUp") (row.previousElementSibling?.firstChild || input).focus();
      else (row.nextElementSibling?.firstChild || (more.hidden ? null : more))?.focus();
    }
  });
  root.hidden = false;
  update();
  window.addEventListener("pageshow", update);
}
