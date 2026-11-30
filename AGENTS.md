# Gage County GOP website redesign

This is the repository-controlled Gage County GOP website, separate from the election publication repository. Follow parent guidance. Authored presentation lives in src/ and scripts/; dist/ is generated.

Public source evidence lives in source-snapshot/ and assets/originals/. Preserve provenance and original wording in the archive. Do not treat historical candidate listings as current authority, infer endorsements, or publish donation template filler as genuine testimony. Site content is in src/content.json; imported source text remains in the inventory.

The voter card is a documented snapshot of ../gage-county-gop, including its uncommitted source at import. Candidate corrections belong in Local Civic Reference and the publication project, then resync. Never scrape candidate facts from the old party site into the card. Keep the card's service worker scoped to vote-2026/ and preserve relative links, judicial qualifications, calendars, and downloads.

Build and check with npm run check. GitHub Pages publishes dist/ from main. The owner authorized the November 30, 2026 cutover to https://www.gagecountygop.org/ using GitHub Pages. Keep registration, nameservers, mail/security records, and the original voter-card deployment intact. Future changes to those services require their own scope. Follow project-docs/DOMAIN-CUTOVER-2026-11-30.md for the cutover record and recovery procedure.

Asset names and provenance follow project-docs/ASSET-NAMING.md. Register assets in src/assets.json and use stable descriptive IDs in code. Preserve captured originals, legacy published URL aliases, and imported voter-card filenames.

Keep the archive, captured originals, and provenance in the repository only. Do not publish archive.html, archival-only media, source-snapshot files, or navigation links to the archive. Public pages must read as the new party website, without old-site migration notes, source-capture labels, or redesign banners. Keep substantive candidate evidence and source links. The user confirmed the second-Tuesday monthly schedule at 7 p.m. and 402 Sports Bar & Grill on November 20, 2026; the first upcoming date is December 8, 2026. The earlier November 10 confirmation remains historical.
