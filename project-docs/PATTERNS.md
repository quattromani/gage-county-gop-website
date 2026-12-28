# Presentation patterns

## Outbound web links

All HTTP/HTTPS links leaving the canonical site's www/apex hostnames open a new tab with `target="_blank"` and `rel="noopener noreferrer"`. The build-time helper `scripts/components/external-links.mjs` applies this consistently to the main templates, legacy routes, and integrated voter card before its service-worker fingerprint is computed. It preserves other relationship tokens (such as nofollow), removes opener, and adds an accessible new-tab description. The full generated-page scan prevents new omissions. Internal navigation, fragments, local downloads, and mailto/tel/webcal handoffs keep their existing behavior. This is generated presentation behavior; archived wording, URL data, and upstream publication source remain unchanged. Meeting directions retain these attributes when their URL is refreshed in the browser.

The authoritative patterns are the generators in scripts/build.mjs and styles in src/style.css; the real pages serve as maintained examples.

- **Page header:** one h1, a short introductory paragraph, and a subject label. About, resources, and contact show the pattern.
- **Resource link:** a whole linked card with an explicit destination. Use for navigation, never for a disclosure action.
- **Organization disclosure:** a native details/summary element containing a brief organization overview; procedural details defer to the constitution. Resources demonstrates keyboard-operable closed/open states. Historical source records stay in the repository, outside the public site.
- **Party participation guide** on Get involved (`committees.html#party-organization`). Shortcuts separate volunteer teams, formal party roles and any local candidate guide. Each native disclosure pairs a question list with a next step and links to the controlling articles. Use the [state party rules, section 7, pp. 13–14](https://ne.gop/wp-content/uploads/sites/32/2025/10/NEGOP-Constitution-8-16-25-1.pdf#page=14) for delegate registration and regular county convention dates. Preserve the conflicting county Article III transcription and keep current guidance separate. Recheck the [state amendments](https://ne.gop/resources/constitution/) before each cycle. The guide works without JavaScript and supports opening several topics together. Review the summaries in `src/participation.json` whenever Articles I, III or IV of `src/constitution.json` change. The renderer in `scripts/components/party-guide.mjs` resolves article references and reuses the state party contact page and county email address.
- **State resources.** Keep state links in `src/content.json` and use the county election office from `src/government.json`. For county officers, [submit an event to the Nebraska GOP calendar](https://ne.gop/events/community/add/) when a local event is open to a statewide audience. Keep the submission form out of public navigation.
- **Meeting notice:** Home and Events render the next second Tuesday from src/content.json. The first date is December 8, 2026. The browser advances it after the meeting day ends in America/Chicago. A generated date follows the confirmed recurrence rule; changes and exceptions must be recorded in source data.
- **Party document:** The platform and constitution are HTML reading pages with a document title and topic or article navigation. The constitution links its original scans after the complete text; platform provenance stays in the repository without a public source block. The constitution's numbered clauses and nested lettered items follow the five scans in order. Its transcription is maintained in src/constitution.json, with the registered address marked as redacted. The platform text comes from the captured source inventory. Presentation may change; source wording may not be silently revised.
- **Photo story:** local image and an explicit caption. Link only to a relevant published destination; the repository archive is not part of the published site and must not be a caption destination. Event-date claims require supporting source context.
- **Mobile menu:** native details/summary remains functional without scripts. Escape closes it and restores focus to summary when scripts are available.
- **Voter card:** imported as a separate path with its own existing styles and offline scope. Do not apply global site styles to its candidate presentation.

Tokens define ink, paper, red, muted text, lines, and spacing. Typography uses system fonts without remote font requests. Image and document links open native files; forms and payment widgets are not simulated. Use contact links when there is no verified backend. Public text addresses visitors directly; migration findings and source-capture notes belong in repository documentation.

The shared stylesheet and script include content-hash query versions. A changed asset receives a new URL, so returning browsers do not combine updated markup with cached old styles or behavior.

Meeting actions on Home, Events, and Contact offer the next occurrence and an Add monthly meetings recurring series. A shared module calculates the date and calendar data from src/content.json. The one-event file has an explicit UTC start; the series has a local 7 p.m. start, monthly second-Tuesday rule, and America/Chicago daylight-saving definition. No end time or attendees are invented. The browser generates future single-event downloads; the build includes an initial .ics fallback. File encoding, escaping, and folding follow [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545#section-3.6.1). Importing either file is a visitor action. Imported files are snapshots, not a live subscription, so later cancellations or changes require an updated calendar import.

The homepage Get involved quick link uses the featured red treatment: the shared var(--red) token, white title and arrow, warm-white supporting text, a narrow warm highlight, and a restrained shadow. Its grid position, size rules, and link destination stay shared with the quick-access strip; hover darkens the background without moving the tile.

The About page mission statement uses a semantic blockquote with unchanged party wording, larger serif text, a red leading rule, and the shared soft background. Its inset spacing and type scale adapt to narrow screens. Keep it distinct from ordinary body paragraphs without adding promotional wording.

## Masthead flag and mobile menu

The proposed site uses a flat, unmodified U.S. flag PNG as a small upper-right masthead accent. Source: Wikimedia Commons, File:Flag_of_the_United_States.svg; 330px PNG rendition, public domain. The source register preserves the original file, URL, checksum, and license. A simple rectangular rendering fits the site's restrained typographic branding and remains legible at small size.

Above 1100px the flag is 70px wide with original proportions, after the desktop navigation and aligned with the header’s right content edge. The desktop navigation has an automatic left margin, separating it from the logo and wordmark. At 1100px and below the flag is hidden, and the native details/summary Menu control uses red, white, and navy bars. The white bar has a subtle edge for contrast on cream. Keep the visible Menu label, keyboard behavior, focus outline, and all navigation links. The flag is decorative context, never a navigation control.

Contact is a plain footer link, rather than a boxed masthead action; it is also omitted from the mobile header menu. Contextual contact calls to action within page content remain available.

## Meeting event handoff

Meeting actions on Home, Events and Contact download descriptively named .ics files. Apple Calendar imports them through its normal import dialog. The event website is the party homepage, not the GitHub hosting URL. X-WR-CALNAME identifies Gage County GOP Meetings when a calendar application displays a calendar name. The physical LOCATION remains the venue and city. The single-event UID is date-specific; the recurring series has one stable UID. No end time, invitation sender, or attendees are invented.

A browser may still display the download origin as GitHub while hosting remains there. The event's visible website and venue are party-facing; domain configuration is separate.

Homepage quick-access labels, descriptions, and destinations are maintained in src/content.json. Their current order is Get involved, Platform, and Constitution. The first card opens the separate committee opportunities page; the Resources organization disclosures remain the procedural overview.

## Page discovery and sharing

Each primary HTML page has a record in `src/page-metadata.json`. Keep navigation labels short. Write a distinct search title and description for the page and select a registered public photo with dimensions and alternative text in `src/assets.json`. The build shares this information across HTML, Open Graph, Twitter cards and Schema.org JSON-LD. Policy dates come from `src/policies.json`.

Update the page’s `modified` date (YYYY-MM-DD) when its main content changes. Use the date of the substantive edit, including important link changes. Check the sitemap page when adding destinations. The homepage and events page also use dated meeting updates. A regular rebuild or a shared footer edit alone leaves the dates unchanged. The XML sitemap and structured page records use the same dates.

The event record on Meetings & events follows the featured meeting. Both the static build and the browser use the public fields from `meetingEvent` in `src/meeting.mjs`. Rebuild after schedule changes so crawlers that skip scripts receive the latest details. Run `npm run check` and `npm run check:boards` to verify both builds.

## Missing-page recovery

404.html uses the ordinary site template, typography, navigation, and accessible structure, with inline search and direct recovery links that work without JavaScript. Search and the missing page share one search module. Its result URLs resolve against the module URL so nested missing paths work. For this page only, the generator resolves `href` and `src` values beginning with `./` against the deployment pathname from `publicBaseUrl` in src/content.json, or the command-local `SITE_BASE_PATH` override. Same-document fragments such as `#main` and `#top` remain on the current document. Ordinary pages keep relative URLs; no HTML `base` element changes their behavior.

This exception keeps assets and recovery links usable when Pages serves the template at an unknown nested URL. Verify the real HTTP 404 response, stylesheet and brand assets, and navigation at both root and nested missing paths. The root override supports direct local template inspection; use the commands and server limitation in [Work locally](../README.md#work-locally). Default and CI builds retain the configured Pages pathname.

## Current sidebar section

Above 900px, every .topic-nav sidebar underlines the last linked section heading to reach the page’s native jump-link inset (the measured masthead height plus a 24px clearance and any section scroll margin). Scrolling in either direction and native anchor navigation use the same reading line; no topic is marked before the first heading. The current link has aria-current="location" without changing keyboard focus or the URL. Updates run at most once per animation frame and also handle load, history restoration, and resizing. At 900px and below the current state is cleared. Plain jump links remain usable without JavaScript. The platform and constitution share this behavior, and future left sidebar document navigation should use the same .topic-nav component.

## Donation band and retained election band

The homepage Donate section replaces the seasonal election band and is the target of the last header link on desktop and mobile. It offers a Givebutter button and a linked lossless QR. The owner selected the supplied QR design, with colored finder squares and its center artwork cleaned. The preserved image is the active asset; it is not replaced by a fresh plain matrix. Both button and QR use the clean campaign URL in src/content.json. Independent ZXing decoding confirmed the final image, including at desktop and phone display sizes.

The donation.qrSource record selects the verified artwork and payload hash. scripts/build-donation-qr.py verifies the source checksum and copies the selected supplied image unchanged. It also retains matrix rendering for the earlier QR sources. The old Venmo and plain Givebutter matrix/assets remain archived. Preserve the white frame around the supplied code, and do not rotate, filter or decorate its data modules. Any future artwork change requires another independent decode check.

The original election band is preserved in scripts/components/election-band.mjs as renderElectionBand(content, arrow); its styles, voter-card build, downloads, and Resources links remain available. A future election update can explicitly reintroduce that component. Do not silently replace its 2026 facts for a later cycle.

The homepage meeting card places its second-Tuesday monthly schedule and configured time immediately above two calendar links styled as buttons. The next-occurrence action is filled; Add monthly meetings is outlined and imports the recurring monthly series. Keep the schedule visible before the actions so visitors can understand the recurring import. Links retain native calendar-download semantics and wrap at narrow widths.

## Government responsibility map

The standalone government guide uses ordinary sections, headings, and links to show state representation alongside county responsibilities. County board and countywide office groups share the county lane without an implied management connection. Service groups describe function rather than appointment or supervision. Officeholders, contacts, service routes, and source checks come from src/government.json; scripts/components/government-page.mjs renders that model. Narrow screens stack the groups and remove connectors. Each office offers task examples, telephone/email contact where verified, and an official-source link. The homepage promotes the guide with a compact full-width reference bar after the meeting section and before Donate. The main menu and footer both label it “Local government.” The entire resource bar is one link, with a descriptive heading and “Explore the guide” action.

The native mobile menu uses its details[open] state to turn the hamburger into a red X: outer bars translate and rotate, while the center bar fades and contracts. A 180ms CSS transition reverses when closed; the panel has a subtle opening fade/slide. Reduced-motion preferences disable icon transitions and panel animation. The same summary toggles either state, with native expanded/collapsed semantics; Escape closes the menu and restores focus. No JavaScript is required for the icon or toggle.

Government guide office, service, and state-representation destinations use CSS :target to show a persistent red outline and contrasting background after an anchor jump. It follows the current URL fragment, including direct links and browser history, without timers, layout shifts, or JavaScript. Only the selected destination is highlighted; question links and map links share this behavior.


## Supervisor district explorer

The government page connects countywide and Beatrice maps to current supervisor contacts through district IDs. The source PDFs are preserved under assets/originals/external. src/supervisor-maps.json contains image-space region geometry and provenance; src/government.json alone supplies the current people and contact information. Printed map keys are never an officeholder authority. The component is scripts/components/supervisor-maps.mjs.

Hover or keyboard focus previews a district, highlighting its geography and supervisor card. Click or Enter pins that selection, updates a live status, and leaves a “View supervisor details” anchor. Touch selection brings the contact panel into view. Numbered 44px links provide an alternative to choosing geography; a district outside the current view opens the appropriate map. The Beatrice outline on the county map opens its detailed view. Maps fit the available column width and display their full proportional height at every viewport size. Map scale controls can enlarge the SVG with horizontal scrolling; the map never has an internal vertical height cap. State uses text, numbered markers, outlines and fill. Reduced motion removes the short fill transition. Without JavaScript, both maps remain visible and every area links to its supervisor card.

These are source-based interactive overviews, not georeferenced parcel/address lookup. The PDF links remain for checking edge locations. County paths follow the thick drawn boundary centrelines; Beatrice paths are traced from the source colour regions with small road/text gaps repaired. A monochrome source-map base retains roads, town labels and context; printed keys, census table and title are omitted from the Beatrice derivative. Map-source colours never encode current people.

## Approved participation hierarchy, November 20, 2026

Shared navigation is Meetings & events, Get involved, About, Local government, Resources, Donate. Meeting updates is a utility/mobile route. The footer includes Local government, Contact, Privacy, Terms of use and Accessibility. The government guide has its own current-page link in both menus. Reference pages have a Resources breadcrumb without falsely marking Resources as the current page. Desktop document sidebars retain current-section underlines; native topic disclosures provide mobile jumps and close after selection.

The global meeting strip uses the existing ink blue with white text; explicit dated change notices use the existing red. Homepage order is shorter hero, full meeting card, Get involved/Platform/Constitution quick links, local activity, Stay informed, government reference, compact donation, contact and footer. On phones the full meeting card precedes its accompanying welcome copy.

Get involved renders src/participation.json. Team interest links prefill the public form with that team and reply-only, while a general unsure route remains available. Keep private form administration and roster records outside the public build. Dated overrides and calendars share src/meeting.mjs. See CONTACT-AND-MEETING-OPERATIONS.md.

## Custom contact dialog, November 21, 2026

Contact actions use one shared native dialog per page, rendered by scripts/components/contact-form.mjs. It becomes full-screen at phone widths; its fixed header keeps Close available while the form body scrolls. Use explicit data-contact-open task hooks and optional team labels. Homepage links retain an Updates fallback; the Updates page also offers a no-script email alternative. No external Google Form is used by the website.

Use visible labels, at least 16px input text and 44–52px touch controls. Enable browser autofill for full name (name), email (email), mobile (tel) and town (address-level2), with appropriate input types/keyboards. Do not read a visitor's saved profile, put contact data in URLs, or save it in local storage. Previous-contact and honeypot inputs intentionally opt out of autofill. A full-name field avoids requiring separate name entry.

Focus moves to the dialog heading, remains within its controls, and returns to the opener on Close/Escape. Validation provides a focused error summary with field links and inline errors. Interest actions preselect the team and reply-only preference. Stopping notices changes the question and does not require the contact method for the channel being stopped, because staff match the existing record manually.

Submission is pending until the private append-only service confirms the matching request UUID. Inputs remain in memory after failure; unchanged retries reuse the UUID. A successful response received while the dialog was closed is shown on reopening. No opaque request, iframe load, or button click counts as proof of saving. See services/contact-intake/README.md and project-docs/ON-SITE-CONTACT-FORM.md.


## Website policy pages

Privacy and Accessibility use the existing page hero and a single readable text column. Their authoritative wording and review date live in src/policies.json; scripts/components/policy-page.mjs renders escaped paragraphs, headings, and links. Use this pattern for factual website information, with a contact route and explicit limitations. Do not add compliance badges, legal claims, response-time promises, or retention periods without evidence/owner policy. The form privacy link opens a named new tab to preserve draft entries; footer links use normal same-tab navigation. The secondary footer avoids repeating header/mobile routes, indicates the current page, and uses 44px-high links with wrapping on narrow screens.

## Shared content boundary

Usable desktop content is capped at 1,280 CSS pixels. The `--content-width` token owns that boundary; `--container-width` adds the shared responsive gutters. Normal `.wrap` sections and the hero use the outer container, while `--content-inset` aligns the full-width utility bar, masthead, and footer to the same content edges. Background bands remain full width. Never remove the hero cap at a large-screen breakpoint.

The quick-access strip uses a full-width section around `.quick-strip-inner`, whose three-card grid caps at the usable content width. On phones the grid still becomes a full-width vertical stack with the existing inset link text. Keep card appearance and focus rules on the inner grid's links.

Use `--column-gap` for primary two-column layouts: 32–64px, with existing smaller-screen overrides. Viewport growth should add outer margins rather than indefinitely widening the space between related content. Long-form `.prose`, constitution, and policy reading columns use a 75ch maximum; padded reading wrappers add their gutters outside that measure. Policy copy aligns to the main content's left edge on wide screens. This is a presentation rule; source content, government geography, and the separate voter-card publication are unchanged.

## Completed-election homepage reference

A compact 2026 resources block follows Donate. It renders src/content.json homeElectionReferences and the shared PartyReveal URL. The completed-cycle label gives the historical material context. The voter card uses the existing internal vote-2026/ route in the same tab, including its website return link, downloads and scoped offline worker. PartyReveal opens a new tab with noopener/noreferrer. The two links are solid muted-red action cards with the established bold sans-serif titles, smaller supporting text, and aligned vector arrows. They sit side by side on desktop/tablet and stack below 600px. The whole card is clickable, and an ink outline provides keyboard focus. Do not add a visible new-tab commentary line. This is a reference route, separate from the primary recruitment actions.

After comparing the original scratched R, the owner requested a revised B: rounded corners, red R, and the original artwork’s blue and red. The owner selected the left-aligned partial R for the website header, footer, and favicon. After a regular build, npm run preview:brand creates a local-only revised-B masthead proof with the original artwork for comparison. Ordinary builds remove it; CI does not invoke this command.

The selected mark is registered as gage-county-gop-mark. Its original SVG owns the geometry and sampled legacy colors; the display derivative is copied without rasterizing. The favicon is generated from that same asset. The shared shell uses the mark with empty alt text alongside the readable party name, and versions image/icon URLs with the source hash. The two wordmark lines use proportional type sizes and tracking so their widths align across desktop and phone sizes. Earlier G and R proposals remain in repository review material. The historical voter-card publication retains its own archived branding.

## Sticky masthead

The shared header sticks at the viewport top with an opaque paper background, existing bottom rule, and a soft ink shadow. Location and meeting notices remain ordinary page content. The header establishes its own stacking layer, with native modal dialogs above it.

A ResizeObserver measures the rendered header and sets --header-height, with responsive CSS fallbacks when JavaScript is unavailable. Root scroll padding, document sidebars and the supervisor panel share --sticky-inset (header height plus 24px). Native anchor navigation and the existing active-section underline use that same reading line. Long desktop topic lists and the open mobile menu can scroll within the available viewport height. Print output makes the header and document disclosure static and removes the shadow.

## Shared palette and donation artwork

brand.palette in src/content.json selects the website theme. The current logo-blue setting uses logo blue #3A4B5F with the prior muted red #AC352C and light button labels. Set it to original to restore the former blue #142D36. The rejected full bright-red theme has been removed. The shared shell keeps browser theme-color in sync. The approved logo and QR artwork retain their own original colors; the voter card keeps its archived publication theme.

The desktop/tablet donation holder is 256px square, containing a 220px QR image. Its white background and padding belong to the image link; the figure caption sits below on the donation band. At 700px and below the entire QR figure and caption are hidden, and the donation text and button occupy one full-width column. Helper copy supports the direct campaign link without referring to a hidden QR.

scripts/build-donation-qr.py prepares the selected verified artwork using its registered source hash and payload record. The full-size 1254px edited master is retained in assets/originals; the 640px lossless PNG display derivative reduces transfer size. Decode the prepared image and a browser screenshot after changing its artwork or dimensions. Superseded plain QR artwork remains archived and excluded from public output.

## Dated guest speakers

Optional meeting.guestSpeakers records in src/content.json carry a nominal monthly date, display name, optional title, confirmedBy and updatedAt. Add one record per person in display order. Use a title only when a separate description is confirmed. The card and calendar download include those descriptions. The notice strip and agenda use names only. Match the scheduled occurrence date even when the meeting is rescheduled. Do not put a speaker on the recurring schedule itself. The shared meeting card lists speakers below the meeting details. The card and the sitewide notice strip both hide speaker information when no guest is scheduled. The regular refresh updates and clears all speaker fields along with the next meeting. Canceled meetings suppress speaker promotion. User confirmation is the authority for an announced appearance; do not infer a topic, duration or RSVP requirement.

The single-event calendar includes all speakers in its description. The monthly calendar uses one dated recurrence exception, combined with any schedule override for that occurrence, so the speaker is never repeated as a guest at future meetings. Source wording and provenance stay in the record rather than being repeated in page templates.

Place the meeting status just above the card. Lead with the date tile, meeting name, time and location. Keep schedule changes with those details. Left-align the optional guest list below them, followed by the calendar actions. Use a 1px divider above each of these last two sections.

## Vector link arrows

Use scripts/components/link-icons.mjs for decorative directional arrows. Its small inline SVG paths use currentColor, fixed geometry, aria-hidden and focusable=false; the link's text supplies its accessible name. arrowIcon provides the inline wrapper; arrowSvg supports SVG map annotations. Do not use Unicode arrow characters for authored link affordances because mobile platforms can substitute emoji artwork. The government map clones the shared rendered icon template for its dynamic details link, with map layout/zoom/print selectors scoped to the root SVG. Imported voter-card source remains unchanged; its website integration navigation uses the shared vectors.

## Leadership portraits

The owner confirmed Patti Quattromani as secretary on December 22, 2026. Leave a leader’s image field absent until the person supplies a portrait. The decorative silhouette uses the same frame as the other officers. The visible caption provides the name and role. Register an approved photo following ASSET-NAMING.md and set the leader’s image field to its asset ID. Keep former officers’ portraits in the archive.

## HTML sitemap

The footer links to `sitemap.html`. Use `scripts/site-index.mjs` to group the public pages and useful section links by visitor task. Each section and link has a label, relative href and optional search terms. The HTML renderer in `scripts/components/sitemap.mjs` uses headings, lists and ordinary links. Visitors can jump to a topic, follow an individual link, or return to the top without JavaScript. On narrow screens the columns stack in reading order.

Use the content for each destination to generate repeated entries. For example, a new village in the government directory receives a matching contact anchor and sitemap link from the same name. Give a new standalone public page one direct entry and group it with related tasks. Keep links to a disclosure on a child inside it so browser fragment navigation reveals the answer. Use the public guide for map searches and keep subapps, private records, redirects, error pages and held previews out of this index. The completed 2026 voter card is a dated reference.

Future header search can use the same groups, labels, hrefs and keywords. Keep the index limited to public fields. Do not export source files or internal notes. The current page adds no search script or data endpoint. The separate `sitemap.xml` continues to list canonical public pages for crawlers. Run `npm run check` after changes.

## Footer social links

Keep the email link and enabled social profiles together in the upper footer. The Facebook mark links to the county party group and the Instagram mark links to @gagecountygopgroup. Each has a 44px keyboard-accessible link. The Contact page uses the same destinations with visible text labels.

Manage profiles in `src/content.json` under `socialLinks`. Only entries with `enabled` set to true reach the footer, Contact page and site index. Before enabling a profile, verify its destination, then rebuild and check the links at phone width.

The SVG marks are unmodified Font Awesome Free 6.7.2 assets by Fonticons, Inc., under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the attribution inside the files. The asset register records the original URLs and hashes. CSS uses the local SVGs as masks, so displaying the icons requires no third-party scripts or requests.
