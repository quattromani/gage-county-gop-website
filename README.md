# Gage County GOP website revision

The county party website, published from this repository through GitHub Actions and GitHub Pages. Captured source content and the imported 2026 voter-card publication remain preserved.

- Production: https://www.gagecountygop.org/
- GitHub Pages address: https://quattromani.github.io/gage-county-gop-website/ (redirects when the custom domain is active)
- Party Reveal: https://partyreveal.com/

## Work locally

Use Node 22 or later and Python 3.9 or later. The [search index](project-docs/SITE-SEARCH.md) uses the Python standard library. No package installation is needed.

```sh
SITE_BASE_PATH=/ npm run check
python3 -m http.server 4187 --directory dist
```

Open http://localhost:4187/. The build produces static HTML in dist/. The command-local `SITE_BASE_PATH=/` assignment gives the missing-page template a root URL base for this local server; it does not change saved production configuration. Inspect that template directly at http://localhost:4187/404.html. Python's basic server does not reproduce Pages' custom missing-page routing.

For the Pages build, use plain `npm run check`. It derives the missing-page URL base from `publicBaseUrl` in src/content.json. GitHub Actions uses that command and publishes dist/ through Pages. Configure Settings → Pages → Source → GitHub Actions. The custom domain is assigned in repository Pages settings. Actions-based publishing does not require a CNAME file. Ordinary pages retain relative URLs in both modes.

## Source ownership

| Location | Responsibility |
| --- | --- |
| src/content.json | Production publicBaseUrl, indexing choice, selected branding/palette and donation route, shared public contact, leadership, homepage links, and meeting schedule/overrides |
| src/participation.json | Owner-supplied committee teams and general descriptions |
| src/policies.json | Privacy, Terms, and Accessibility wording, links, and review date |
| src/contact-intake.json | Public submission endpoint and notice wording version; no private contact records |
| services/contact-intake/ | Append-only Google Apps Script service and deployment runbook |
| src/meeting.mjs | Shared occurrence, dated notice, and calendar model |
| src/assets.json | Stable descriptive asset IDs, titles, source checksums, display paths, and legacy aliases |
| src/constitution.json | Clause-level transcription of the five original constitution scans, with source-page paths |
| source-snapshot/inventory.json | Extracted original text, URLs, asset provenance, and capture date |
| source-snapshot/*.html | Unaltered public source pages, retained as historical evidence |
| assets/originals/ | Preserved captured media and descriptively named user-supplied originals |
| assets/web/ | Descriptively named display derivatives grouped by subject; originals remain unchanged |
| scripts/build.mjs | Semantic page composition and voter-card integration |
| src/style.css | Design tokens, layouts, and responsive patterns |
| src/site.js | Meeting refresh, document disclosures/scrollspy and menu |
| vendor/county-map/ | Public snapshot from Gage County Workspace. Run `npm run sync:map` after map changes, then `npm run check`. See [the government guide](project-docs/GOVERNMENT-PAGE.md). |
| vendor/voter-card/ | Imported publication source and required rendered downloads |
| project-docs/ | Brief, source review, import manifest, and verification |

The captured source contains conflicting and outdated material. The repository archive identifies that status and is excluded from the public build. Its donation template and generic testimonials are migration evidence, not current party claims. Current candidate facts belong in Local Civic Reference, flow through the existing GOP publication, and are then imported here. Inclusion is not endorsement.

## Party documents

The platform at `platform.html` renders the captured public wording from `source-snapshot/inventory.json`. The constitution at `constitution.html` renders `src/constitution.json` as navigable text and links to all five unchanged original scans below it. The scan's registered address is blacked out; the transcription explicitly marks that redaction and does not infer the hidden text. Review the scans when updating the transcription, preserving the source's spelling, punctuation, capitalization, and substantive wording. The page layout and clause grouping may change without changing that wording.

## Voter-card import

The imported source was captured from the local gage-county-gop working tree on October 26, 2026, including uncommitted changes. VOTER-CARD-IMPORT.json records the parent commit and exact imported hashes. This completed-2026 reference includes 83 candidate listings, judicial retention questions, five calendar events, PDF/image downloads, and a sticker.

The only publication-source adaptation is its public base URL. The website build adds a return link and Party Reveal navigation, intentional noindex metadata for the completed-election reference, and a new cache fingerprint to the generated card. The original publication project and deployment are untouched. Only /vote-2026/ has an offline worker. PDFs can be saved directly for offline use. The worker can serve previously cached public copies, but the current card offers no new-save controls and does not provide a first-visit offline copy. Contact requests are never part of that cache.

To refresh, first complete and validate candidate/artifact changes in the original project. Copy the required src/ tree, build-gop-web-card.mjs, relevant output/pdf downloads, and provenance into vendor/voter-card. Record upstream status and file hashes, then retain the official website publicBaseUrl in publication.json. Run npm run check and inspect the published card. Avoid maintaining candidate corrections in this copy.

## Refresh the public archive

scripts/capture.py uses Python's standard library to capture the public sitemap, linked pages, and content media. Running it makes live network requests and overwrites the dated snapshot, so preserve the previous capture in Git first. Inspect changes before rebuilding. Register new assets in src/assets.json after reviewing the capture. scripts/optimize-images.py requires Pillow and regenerates the registered WebP derivatives. See [asset naming and provenance](project-docs/ASSET-NAMING.md) for the convention and examples. Image derivatives are committed, so normal builds need only Node.

## Rights and private data

Public availability does not establish a new license. Original media and text retain their owners' rights. No blanket license is assigned to source media or imported publications. This repository contains public-site material, not Squarespace private drafts, submissions, billing, credentials, or original layered design files. See project-docs/CONTENT-REVIEW.md for the remaining content-owner questions.

## Hosting and recovery

Public-page analytics is configured in `src/analytics.json` and initialized by `src/analytics.js`. See [Analytics operations](project-docs/ANALYTICS.md) for scope, privacy settings, and post-deployment verification. Historical voter-card and recovery routes remain untagged.

Changes on main trigger a checked Pages release. Failed checks prevent deployment. Recover by reverting the responsible source commit and pushing; do not edit dist/. The owner authorized the official-domain cutover on November 30, 2026. See project-docs/DOMAIN-CUTOVER-2026-11-30.md for DNS snapshots and recovery. Main pages are indexable with canonical/share URLs; the 404 template, compatibility routes, and completed-election voter card retain intentional noindex directives.

## Public review version

The source archive and archival-only media remain in Git, but archive.html and source-snapshot files are not published. The public website has no archive links, old-site navigation, migration caveats, or redesign banner. Candidate sourcing remains visible because it supports the election reference. The user confirmed meetings on the second Tuesday of each month at 7 p.m. Central at 402 Sports Bar & Grill, starting with December 8, 2026. The schedule is maintained in src/content.json and rendered on Home and Events. The single-event link advances after meeting day in Central time; Add monthly meetings imports a recurring series with dated exceptions. Imported calendar events do not receive later website corrections automatically. Governance procedure details defer to the constitution rather than repeating contradictory historical summaries.

## Participation and important notices

Navigation and homepage ordering prioritize attending, helping, and keeping contact details current. The Get involved page uses the seven teams supplied by the owner. Government Guide links directly to the map and directory. Search opens the searchable sitemap. The footer includes Resources and Sitemap. Resources includes a shortcut alongside party documents and organization information. The custom on-site form handles add/update/stop requests and optional committee inquiries, using a full-screen phone layout and desktop dialog. Autofill is enabled for name, email, mobile and town. Requests go through an append-only Apps Script endpoint into the private Incoming requests tab for manual review; the website contains no private roster. Sending remains manual. See [contact and meeting operations](project-docs/CONTACT-AND-MEETING-OPERATIONS.md) for ownership, review, suppression, dated meeting changes, and calendar limits.

## Executive preview readiness

Privacy, Terms of use, and Accessibility are linked from the secondary footer alongside Local government and Contact. Their wording reflects actual service use and known limits. See [current validation status](project-docs/VALIDATION.md#current-status-november-24-2026) for the audited artifact, verification evidence, and unresolved launch work. The review records public preview e4225ca and the subsequent scoped 404 repair; check the [Pages workflow](https://github.com/quattromani/gage-county-gop-website/actions/workflows/pages.yml) for release status. The [November 21 preview readiness report](project-docs/EXECUTIVE-PREVIEW-READINESS-2026-11-21.md) remains a historical record of that earlier review. Neither review replaces Squarespace or provides blanket official-launch clearance.

## Logo comparison and 2026 homepage references

The compact homepage 2026 reference block follows Donate and uses `homeElectionReferences` in `src/content.json`. The voter card opens on the internal route; PartyReveal opens a new tab. After a regular build, `npm run preview:brand` creates a local-only masthead proof of revised B, a rounded R badge using the original logo’s colors. Ordinary builds remove that review overlay; the selected left-aligned partial R is applied to the website header, footer, and favicon. See [November 23 team feedback](project-docs/TEAM-FEEDBACK-2026-11-23.md).

The shared theme currently uses logo blue with the prior muted red (`brand.palette: "logo-blue"`); `original` restores the previous blue. `python3 scripts/build-donation-qr.py` prepares the checked 640px QR display derivative from its preserved full-size artwork (requires Pillow). The selected artwork and campaign payload verification live in `src/donation-qr-givebutter-supplied.json` and the asset registry.

## Production routing

The build generates robots.txt and a sitemap of primary pages from publicBaseUrl. src/legacy-routes.json preserves 22 former Squarespace addresses. Equivalent pages use a static refresh plus a visible fallback link and canonical URL; GitHub Pages cannot provide per-route HTTP 301 rules. The former school board address opens the school picker in builds with the local boards directory and the district map in builds without it. The retired cart and unknown URLs return the branded 404. Source originals and those historical route decisions remain separate from current government facts.
