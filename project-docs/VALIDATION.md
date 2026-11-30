# Website verification

## Domain cutover, November 30, 2026

Production commit `1b1db6f95ff1129eef10cad4061b1534100963b8` passed all 28 checks and deployed through GitHub Actions run `46487517871`. The official base URL, canonical/share URLs, indexing rules, sitemap/robots output, root 404 recovery, and legacy-address routing are published. All five website DNS records were saved and independently observed through public DNS. Registration, nameservers and email-security records were preserved.

HTTP smoke checks passed through the official domain for representative content and legacy routes, robots/sitemap, and a nested unknown path returning 404 with working assets and a root homepage recovery link. All 38 checked Home/Events/voter-card assets and downloads matched the build, including calendar and PDF MIME types. Evidence is in `review/domain-cutover-2026-11-30/`.

**Pending: HTTPS certificate issuance and enforcement.** GitHub's health check still sees a stale www destination, and secure requests fail hostname validation. A browser review was blocked by that certificate error; no warning was bypassed. Secure production-origin form delivery, desktop/phone rendering and canonical-host redirect checks must follow certificate readiness. See DOMAIN-CUTOVER-2026-11-30.md for the execution record and remaining steps. The November 24 evidence below remains historical; no cross-browser or service-delivery claims are expanded by changing the domain.

## Preview status, November 24, 2026

**The approved 404 repair passed local verification. The evidence below records the working tree before commit and deployment; production verification belongs to the release follow-up. This is not an official-launch clearance.**

The preceding read-only review checked the public Pages preview at source commit `e4225ca080d948604c8d519ac7af5e23587a80f2`. All 15 checked HTML routes matched a fresh build, including the 404 template and imported voter card. That public release returned HTTP 404 for missing URLs, but a nested missing URL broke the template's assets and recovery links. The approved maintenance scope is the 404 URL repair, its regression check, and current-state documentation. Image optimization and page-description changes remain separate follow-up work.

The repair roots only the missing-page template's local asset and navigation URLs at the deployment directory. `src/content.json` owns the public preview base URL; `SITE_BASE_PATH=/` selects the localhost-root variant for local checking. Fragment links remain on the displayed missing page. Ordinary pages retain their relative URLs. Artifact comparison confirms that only `dist/404.html` changed; existing page copy, assets, voter-card output, and public contact-service configuration are byte-identical.

Both the default Pages build and the isolated localhost-root build passed all 26 repository checks using Node v24.22.3. The new regression test rejects the original broken 404 artifact. Chromium 158 verified 12 rendered missing-page cases: two deployment bases, three missing-path shapes, and phone/desktop widths. It also checked each base without JavaScript. All returned HTTP 404 with working styles, images, fragments, and homepage recovery. The 12 scripted page scans reported no axe-core 4.10.3 violations or script/resource failures. This fixture reproduces Pages fallback behavior; the repaired artifact still needs verification after an authorized deployment.

Evidence: [404 browser checks](review/launch-checklist-2026-11-24/404-browser-verification.json), [default build checks](review/launch-checklist-2026-11-24/build-check.txt), [root-preview checks](review/launch-checklist-2026-11-24/root-preview-check.txt), and [artifact manifest](review/launch-checklist-2026-11-24/artifact-manifest.json). The [preceding preview review](review/launch-checklist-2026-11-24/preview-review.json) records unaffected-page observations. Phone and desktop 404 screenshots are retained in that same directory. Evidence and diagnostic tooling are excluded from the public build.

### Revised launch-checklist coverage

Pass applies only to the stated checks. Not checked identifies missing evidence or an unresolved decision; it does not establish a defect or permission to expand this batch.

| Area | Verified checks and remaining limits |
| --- | --- |
| 1. Purpose, content, authority | Pass: structured sources, source fidelity, confirmed meeting configuration, and current navigation. Not checked: renewed owner review of every current fact and media permission. Givebutter uses the existing owner-approved destination. |
| 2. Journeys and states | Pass: tested menus, dialogs, committee prefill, stop requests, validation, simulated failure/retry/success, and repaired local 404 recovery. The 36 checked public destinations/service endpoints returned successful responses. This does not verify every remote page's content. |
| 3. Responsive/browser support | Pass: seven representative public pages at 320, 390, 768, and 1280px without horizontal overflow, plus the repaired 404 checks above. Not checked: physical devices and other browser engines. |
| 4. Accessibility | Pass: automated scans of 14 root templates, selected keyboard/focus interactions, and the repaired 404 cases. The voter-card skip link works despite one landmark best-practice advisory; no imported-card change was made. Not checked: full screen-reader, document, image-overlay, and SVG contrast evaluation. |
| 5. Build and artifact | Pass: 26 checks in each build mode, preserved captured-source/media hashes and publication bytes, archive exclusion, and the retained artifact manifest. A limited current-source/recent-history pattern review found no matching secret patterns; this is not a complete credential audit. |
| 6. Security and boundaries | Pass: observed preview HTTPS, server-validation and basic rate-limit source tests, and public/private output checks. Not checked: current deployed enforcement beyond read-only service metadata, a full application-security review, and final security-header policy. |
| 7. Privacy and services | Pass: documented host logs and Google intake, explicit notice choices, direct-email alternatives, and no observed tracking cookies or normal-page third-party requests. Not checked: current staff access, retention decisions, and operational fulfillment. No analytics or cookie interface was added. |
| 8. Performance | Pass: zero observed layout shift in the recorded cold-load samples. Follow-up: two samples per width measured courthouse-image LCP around 2.6s at 390px and 6.2s at 1280px under 1.6Mbps download, 150ms latency, and 4x CPU slowdown. These are laboratory observations, not field Core Web Vitals or percentile results. Image delivery remains deferred. |
| 9. Hosting/routing/caching | Pass: existing preview delivery and the repaired template in the local Pages-shaped fixture. Not checked: the deployed repair, old-tab/new-release compatibility, and recovery across a real release transition. Official-domain migration remains outside this batch. |
| 10. Discovery/sharing | Pass for preview scope: intentional noindex, existing titles, share image, and site icon. Page-specific descriptions remain optional follow-up. Public indexing and sitemap decisions belong to the official-launch scope. |
| 11. Identity/forms/transactions | Pass: client validation and mocked receipt/retry behavior; source tests cover server validation, honeypot, duplicate protection, and configured limits. Live metadata responds with the expected version. No real request was submitted today; the last retained persistence evidence is November 21. Accounts are not implemented; donations use external Givebutter. |
| 12. Offline/alternate outputs | Pass: calendar behavior, preserved download bytes, and scoped worker checks. The fresh-visitor browser observation found no offline-save control or populated cache; saved PDFs remain the available offline route. Not checked: complete assistive-technology access to downloadable materials and native calendar/share handoffs. |
| 13. Operations/recovery | Source recovery is documented. Not checked: assigned inbox-review coverage, private-sheet backup/restore, alert routing, and operational recovery exercises. These need owner decisions and evidence rather than automatic implementation. |
| 14. Release/follow-up | Not checked at review time: production verification of this batch. No deployment or release action occurred during the recorded review. Remaining browser, accessibility, performance, policy, and operational work requires its appropriate scope. |

The [performance observations](review/launch-checklist-2026-11-24/performance-observations.json) retain conditions and both samples. The current brief and README identify this section as the current status; the dated records below preserve their original findings. The shared guidance checkpoint found no unresolved material conflict. The 404 exception is documented as a project pattern.

## Initial preview, October 26, 2026

Target: public GitHub Pages design preview, repository quattromani/gage-county-gop-website. Reviewed October 26, 2026. This is a review revision, not a replacement of the production Squarespace site.

### Passed before release

- Node build and eight behavioral/integrity tests: all local links and anchors, source inventory and all 36 asset hashes, full platform and archive text preservation, document landmarks/alternatives, exact voter-card candidate inclusion, original download bytes and five calendar milestones, offline retrieval and scope boundaries, and archive filtering/direct-link behavior.
- Browser inspection of homepage and all substantive templates in the in-app Chromium browser. Phone-width checks at 390 CSS pixels found no horizontal overflow on homepage, about, events, resources, platform, contact, archive, or voter card. Desktop checks covered all pages. No broken images appeared in those page observations.
- Mobile menu opens and Escape closes it; archive browser search for Dennis returns four source pages. Source disclosures, explicit email destination, and Party Reveal/voter-card links were inspected.
- Voter-card CSS and behavior remain imported; return navigation is separate. Offline worker is scoped to vote-2026/ and its cache fingerprint includes the integration change.
- Public source pages, original assets, capture provenance, imported-publication hashes, local design decisions, and maintenance directions are in the repository. No remote font, analytics, payment widget, or form backend was added.
- Shared guidance and front-end launch checkpoint: no material divergence requiring a global guidance change. Uncertainty is modeled rather than silently resolved. Candidate corrections remain upstream.

### Limits and follow-up

- No full WCAG conformance claim: screen readers, real iOS/Android devices, other browser engines, automated axe coverage, and 200% text enlargement have not been fully exercised. Native controls, semantic HTML, focus styles, and narrow-screen reflow have targeted coverage.
- Constitution remains five source images, without a verified accessible transcription. Original event dates, meeting year, governance contradictions, contribution destination, current roster confirmation, and asset rights need owner review before official replacement.
- Card offline behavior has a service-worker harness test; full on-device offline installation and native calendar/share-app handoffs are not re-certified here. No calendar subscriptions, social posts, or donations were made.
- No field performance data or Core Web Vitals claim. The static build has no third-party runtime dependencies and uses locally optimized images, but no measured mobile-network budget is claimed.
- Private Squarespace drafts, submissions, account settings, and unpublished originals are outside this public capture.
- GitHub Pages controls response headers; the card's historical _headers file is preserved but Pages does not apply it. Verify calendar media types on the deployed host.

Public pages carry noindex metadata for review. This reduces unintended indexing; it does not make the preview private. No custom domain, DNS, original publication, or Squarespace changes are part of this release.

### Production verification

Deployment results and live-path checks are reported in the delivery conversation. The workflow runs these same eight checks before publishing dist/. Reverting source and pushing triggers a checked recovery release.

## Headshot and asset naming update, October 26, 2026

Replaced Max Quattromani’s leadership portrait with the user-supplied photo. Registered all 37 display images with stable descriptive IDs, human-readable titles, original checksums, and subject folders. All 36 previously published image paths are generated as compatibility aliases; archived originals and the voter-card import are unchanged.

The eight checks pass with expanded asset validation covering unique IDs and paths, naming rules, original checksums, capture coverage, and byte-identical compatibility aliases. Browser review confirmed the new portrait, title, alt text, and caption at desktop and 390-pixel phone width. Shared guidance checkpoint found no material divergence; the naming convention is local to this project as requested.

## Public review cleanup, October 26, 2026

User confirmed November 10, 2026, at 7 p.m. Removed source-capture, old-site, and redesign commentary from public pages; retained substantive election sourcing. Excluded archive.html and archival-only media from dist/ while retaining the full repository archive and original checksums. Public organization descriptions defer contested procedure details to the constitution. Build checks now verify archive exclusion and confirmed meeting rendering. Earlier archival and date limitations above describe the historical preview, not this revision.

## Meeting calendar action, October 26, 2026

Homepage, events, and contact meeting actions now use one generated .ics event for November 10, 2026, at 7 p.m. Central, at 402 Sports Bar & Grill, Beatrice, Nebraska. A ninth check verifies all three destinations, the exact UTC start, location escaping, CRLF encoding, line folding, and absence of a fabricated duration or attendees. Existing election calendars remain unchanged. No event was added to a personal calendar during verification.

## November 20, 2026 meeting recurrence update

The current meeting source starts December 8, 2026 and repeats on the second Tuesday of each month at 7 p.m. Central at 402 Sports Bar & Grill. Home and Events advance after the meeting date ends in America/Chicago; the Contact single-event link follows the same date. All three pages also offer an Add All recurring .ics series. `npm run check` passes 11 checks, including Central midnight, year rollover, daylight saving offsets, and the recurring calendar rule. The build provides an initial single-event file when JavaScript is unavailable; the future-date rollover requires JavaScript. A local browser preview could not run in this environment because port binding and file URLs were blocked. This work has not been published to GitHub Pages.

## November 20, 2026 party document transcription

The five original constitution PNGs were inspected page by page, with OCR used as a drafting aid and manual correction against the scans. The text is stored by article and clause in `src/constitution.json`; the source-page paths and unchanged bytes are checked during the build test. The first scan's address is visibly redacted, so the text marks that omission. The platform wording remains sourced from the captured inventory and now has an original-page link after the text. The local `constitution.html` page was reviewed in the browser for article navigation, reading order, and links to all five originals. `npm run check` passes 12 checks. This local change has not been published.

## Approved participation refactor, November 20, 2026

The owner approved the creative-direction recommendations, then supplied seven committee teams and requested the existing dark blue/red palette for the meeting strip. Implemented locally; no commit, push, live Squarespace/DNS edit, or Pages release performed.

- `npm run check`: 18 checks pass. New coverage includes canceled-date retention, venue/hour changes, moves earlier/later/across months, recurring exceptions with stable UIDs, Central midnight, DST and nonexistent local hours, invalid configurations, navigation/home ordering, intake routes, and private admin-ID/QA-data exclusion. Source text, asset hashes, voter-card inclusion/downloads and offline scope checks continue to pass.
- All 11 authored pages reviewed at 390×844, 768×1024, 1024×768 and 1440×900 CSS pixels. No horizontal document overflow or loaded broken-image elements found in those observations. Saved bounded layout results in `review/participation-refactor-2026-11-20/responsive-results.json`. Final blue strip and expanded committee content reviewed again on phone and desktop.
- Native Chrome browser zoom visibly set to 200%; Home, Updates, Events, Get involved, Resources, Constitution, Platform and Government reflowed without horizontal document overflow. Zoom reset afterward. This is browser zoom coverage, not a claim of full text-only enlargement or accessibility conformance.
- Mobile menu opens with an X, Escape closes it and returns focus, and clicked navigation links close it. Mobile topic disclosure opens, jumps to an article, and closes. Desktop Constitution article/current underline verified; Platform follows the same shared scrolling navigation.
- Public Google Form tested while signed out: one fictional `QA TEST` request submitted, accurate receipt-for-review confirmation shown, response observed in its linked private Sheet. No member records imported; Contacts remains empty. The single QA response remains explicitly marked and must not enter the roster. Mobile update/stop routes preselect their task; interest routes select reply-only. Candidate Survey link also prefilled the correct team.
- Private workbook and Form editor access verified separately as owner-only. Public responder access is distinct. Results summaries, response editing and the one-response account requirement are off. Owner notifications for new incoming requests are enabled. All three native workbook tabs visually inspected; Instructions title and response wrapping adjusted for readability. Workbook uses America/Chicago.
- Contact sending, register review, correction matching and suppression remain manual. Named executive-team/appointed-member Google accounts are still required before collaboration access can be granted. No membership, committee appointment, voter registration, email/text campaign or PWA is created by intake.

Limits: no real-device iOS/Android, other browser-engine, assistive-technology, delivery-provider, native calendar re-import or usability-study certification. Calendar downloads remain snapshots. No attendees, durations, workload commitments or unconfirmed committee vacancies are fabricated. See CONTACT-AND-MEETING-OPERATIONS.md for maintenance and operating ownership.

Final follow-up: all Google contact-form links now request a new tab with `noopener noreferrer`, accessible link labels, and an advance explanation. Verified a Candidate Survey interest link opened a separate Chrome tab while preserving the committee page, team field and reply-only choice. The in-app browser's automated popup inventory did not expose a new tab; the native Chrome handoff was confirmed. All 18 checks still pass.

## On-site form conversion, November 21, 2026

24 automated checks pass, including six new submission-service/client contracts. Signed-out phone-width inquiry successfully saved to Incoming requests and returned an on-site matching-ID receipt. No Google Forms navigation, account login, roster lookup or automatic contact modification is involved. New intake consent and deployment were explicitly approved by the owner at Google's permission checkpoint.

Manual form review: widths 320, 390, 768 and 1280; 16px autofill-compatible inputs; mobile full-screen layout; committee/reply-only preselection; validation summary/field links; retained values after failure; keyboard containment, Escape and focus return. Native autofill metadata was checked; physical-device autofill/keyboard behavior remains unverified. The selected Updates handoff sentence was removed. See ON-SITE-CONTACT-FORM.md for full evidence and operational limits.


## Executive preview and policy pages, November 21, 2026

Added structured Privacy and Accessibility pages and a secondary-only footer. All 24 build/service checks pass. axe-core 4.10.3 found zero reported violations across 13 pages, the 404 template, and open/validation dialog states after landmark and ARIA cleanup. Scanner manual contrast-review entries remain; no conformance certification is claimed. New policy pages and Home fit at five widths from 320px to 1280px; footer links measure 44px high. Mobile menu, committee preselection, footer policy routes, District 3 selection, and Treasurer question highlighting were exercised. Temporary audit/metrics tooling is excluded from the final artifact. See EXECUTIVE-PREVIEW-READINESS-2026-11-21.md and review/executive-preview-2026-11-21/ for scope, hashes, evidence, operational limits, and official-launch follow-ups. No release or domain change performed.

## Shared content boundary, November 22, 2026

The masthead, utility bar, meeting strip, hero, main content, quick-access grid, and footer now share a 1,280px usable desktop boundary. Full-width background bands remain. Major column gaps stop at 64px, and document/policy reading columns stop at 75ch. The hero's former above-1,600px uncapping rule was removed. Styles remain content-versioned by the build.

All 24 existing build/service checks pass. Chromium measurements at Home widths 320, 390, 768, 1024, 1440, 1920, 2560, and 3440 showed no horizontal overflow. At 1440px and above, header/hero/meeting/card-grid/footer usable widths measure exactly 1280px and their outer content edges agree. At 2560px their edges are x=640 and x=1920; at 3440px, x=1080 and x=2360. Platform, Constitution, Government, Privacy, Committees, Contact, and Updates were also checked at 2560px; six reference/contact pages were checked at 320px and 768px without horizontal overflow. This is viewport/geometry coverage, not physical-device or cross-engine certification.

Evidence: review/content-boundary-2026-11-22/. The separate voter card, private submission service, and official domain were not changed. This correction is local until explicitly committed/pushed.

## Team feedback and cleanup, November 23, 2026

All 24 repository checks pass; git diff --check passes. Final output excludes the local brand review and archival-only media. The approved logo source, display SVG and favicon are byte-identical. Superseded plain Givebutter QR artwork remains repository-only. The active QR display PNG is 640px and 256,440 bytes, reduced from the preserved 1254px, 981,054-byte edited master. ZXing-cpp 3.1.1 independently decoded the master, prepared and built derivatives, resizes at 640/220/104px, and desktop/phone browser screenshots to the clean approved campaign URL. No payment submitted.

Chromium review after cleanup: no horizontal overflow at 320, 390, 768 or 1280px. QR holder/image widths are 256/220px on desktop and tablet, 128/104px on phone, with captions below. Wordmark lines remain aligned (164.430/164.438px desktop; 125.281/125.266px at 320px). Mobile menu opens within the viewport, Escape closes it and returns focus. Sticky desktop header stays at y=0, bottom=107px; Crime and Public Protection anchor settles at y=131.063px and the active sidebar at y=131px. Palette is #3A4B5F blue and #AC352C red.

Evidence: review/team-feedback-2026-11-23/cleanup-final-desktop.jpg and cleanup-final-mobile.jpg. Built artifact SHA-256 (sorted relative paths, NUL separators, file bytes): 0f306d9a74344d4356b64208e14c82c94ca221b5e2d325020511ae778a1bb11b. This is Chromium viewport coverage; physical devices, other engines and complete accessibility conformance are not claimed. No private intake service or voter-card source changed. Nothing committed or deployed during cleanup.

### Mobile donation follow-up

The owner requested removing the QR figure from mobile. At 700px and below, the full figure and caption are hidden and the text/button use one column. Helper copy now directs visitors to the campaign without mentioning a hidden QR. Chromium verified 390px and 700px with the QR hidden, and 768px and 1280px with it visible. The button remains visible and there is no horizontal overflow at these widths. All 24 checks and git diff --check pass. Screenshot: review/team-feedback-2026-11-23/donation-mobile-no-qr.jpg. This follow-up is local and uncommitted.

## December guest speaker, November 23, 2026

Added the owner-confirmed December 8 appearance of Nebraska Attorney General Mike Hilgers as a dated optional speaker record. Home and Events use the shared upper-right card treatment; all authored pages receive the matching announcement strip. Native calendars include the speaker only in the dated occurrence. No speaker label appears for an unannounced meeting.

All 25 build/service checks pass, including speaker rollover at Central midnight, absent-speaker rendering, rescheduling, cancellation, configuration validation and calendar recurrence isolation. Chromium review confirms the speaker and strip at phone/tablet/desktop widths 320, 390, 768 and 1280 with no horizontal overflow or clipped speaker/card headings; Home and Events were visually reviewed. Proofs: review/guest-speaker-2026-11-23/. Checks cover the local artifact; no commit, push or deployed update performed for this change.

Guest-speaker card follow-up: added the matching full-width horizontal divider below the card heading. Desktop and 390px phone review confirmed the upper and lower rules both compute to 1px solid #D6D8CE; no phone overflow. All 25 checks pass. Evidence: review/guest-speaker-2026-11-23/meeting-card-dividers-desktop.jpg and meeting-card-dividers-mobile.jpg.

## Vector link arrows, November 23, 2026

Replaced authored directional link/button characters with shared inline SVG geometry to avoid iOS emoji substitution. Header/footer, committee actions, form submission, calendar/meeting links, 2026 references, map annotations and the dynamic supervisor details link use inherited link colors and decorative non-focusable SVGs. All 25 checks pass, including an assertion against Unicode link arrows in authored page output.

Chromium phone review at 390px confirms ordinary vector arrows and no horizontal overflow; the Candidate Survey dialog opens and closes normally with a vector on Send request. Government District 3 selection creates the vector details link; zooming updates root maps without enlarging the nested icon as an independent map. Screenshot: review/vector-link-icons-2026-11-23/committees-mobile.jpg. A physical iOS/Safari recheck remains unverified; using SVG removes the font/emoji substitution path. Changes are local and uncommitted.

## Homepage resource action cards, November 24, 2026

Replaced the two open editorial links below Donate with muted-red cards. Titles use the established bold sans-serif treatment at 18px; supporting copy remains 14px, and SVG arrows align at the upper right. Cards sit side by side above 600px and stack on phones. Removed the visible new-tab note while preserving the internal voter-card destination and PartyReveal target/rel.

All 25 checks and git diff --check pass. Chromium reviewed at 320, 390, 768 and 1280px with no horizontal overflow or clipped card contents. Keyboard focus has a contrasting 3px ink outline with a 4px offset. Evidence: review/resource-action-cards-2026-11-24/. No physical iOS review or public deployment performed.
