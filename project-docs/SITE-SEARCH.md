# Site search

Visitors may know a name, a task, or a topic. Keep the complete HTML directory usable without scripts. Use the site's existing typography, ink, red accents, and links. Show five matches at a time in normal page flow, with a clear route to more. Keep the query in memory and out of analytics, URLs, and storage.

## Build and review

1. Move Resources to the footer and use Search in both menus. Preserve sitemap.html and the footer Sitemap link.
2. Combine reviewed sitemap labels and keywords with the text of the same build's public pages. Keep one record per destination. Include board profiles only when rendered, distinguish the 2026 voter card, and direct address queries to the map.
3. Verify examples, links, keyboard behavior, narrow layouts, and the difference between ordinary and preview output before release.

The index covers first-party page text, including collapsed content, meeting information, and the published voter card. Use the map for individual parcel and address lookups. External pages, file contents such as PDFs, raw records, private forms, redirects, and the archived site are outside the index. The sitemap itself supplies the directory rather than duplicating its links as search results.

## Maintenance

Run `npm run check` and `npm run check:boards`. The build passes rendered content and the directory in `scripts/site-index.mjs` to `scripts/search-index.py` through standard input. The extractor uses the standard library and reads text, never complete source records. The build appends the resulting records to `src/search.mjs` in the output folder and versions that module by its contents. Only the sitemap loads it.

Add a link in the site index for any new section that deserves its own search destination. Use its keywords for common questions or alternative names. New board profiles and voter-card sections are discovered from their markup. Text without a separate destination belongs to its nearest indexed parent. Check the published labels and anchor links in both builds. Rebuild when a roster or meeting changes. Search results reflect the latest build while the meeting calendar can advance in the browser.
