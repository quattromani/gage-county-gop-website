// Generated HTML is controlled by our templates. Skip script/style/comment content
// and allow > within quoted attributes.
const tokens = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<a\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
const attribute = (name) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\x60]+))`, "i");
const value = (tag, name) => {
  const match = tag.match(attribute(name));
  return match ? (match[1] ?? match[2] ?? match[3]) : null;
};

export function openExternalLinksInNewTabs(html, siteUrl) {
  const host = new URL(siteUrl).hostname;
  const siteHosts = new Set([host, host.startsWith("www.") ? host.slice(4) : `www.${host}`]);
  return html.replace(tokens, (tag) => {
    if (!/^<a\b/i.test(tag)) return tag;
    const href = value(tag, "href");
    if (!href) return tag;
    let url;
    try { url = new URL(href.replaceAll("&amp;", "&"), siteUrl); } catch { return tag; }
    if (!["http:", "https:"].includes(url.protocol) || siteHosts.has(url.hostname)) return tag;
    const rel = new Set((value(tag, "rel") || "").toLowerCase().split(/\s+/).filter(token => token && token !== "opener"));
    rel.add("noopener");
    rel.add("noreferrer");
    const description = value(tag, "aria-description") || "Opens in a new tab";
    let result = tag.replace(attribute("target"), "").replace(attribute("rel"), "").replace(attribute("aria-description"), "");
    result = result.slice(0, -1) + ` target="_blank" rel="${[...rel].join(" ")}"`;
    result += ` aria-description="${description.replaceAll('"', "&quot;")}"`;
    return result + ">";
  });
}
