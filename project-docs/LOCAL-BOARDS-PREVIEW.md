# Local boards and elections preview

Local review only. The Gage County GOP site, December 22, 2026.

## Brief and placement

Residents arrive with a community, district, or address. A prospective candidate needs the next regular seat cycle, ward, and election office. Keep the experience local, legible, neutral, specific, and quick on a phone. Follow the existing guide's paper, ink, and red accents. The map is geographic and interactive. Board records need a compact, dated list that keeps roles, terms, and sources together.

Reviewed the current 14 main pages, county map, voter card, utility pages, and compatibility routes. Government Guide keeps the address lookup and map first, followed by the contact directory and then the board finder. Get involved places the election guide between volunteering and party organization. Link the board finder to upcoming seats and each seat back to its board where available. Resources and the homepage already lead to the guide. Keep party meetings, events, leadership, contact, signup, endorsements, policy and governing documents, and the completed 2026 voter card separate. Keep the published city and village route. The former school-boards address opens the school picker when the boards directory is available and the address map otherwise.

## Acceptance

- Preserve the working map and direct directory link. Link each school result to its board without collecting an address.
- One board at a time, direct links, keyboard access, and a usable list without scripting. Distinguish a county or school listing, election evidence, and actual service. Show gaps and sources beside the affected board.
- Project regular elections from past contests and term rules. Never infer a vacancy, candidacy, or filing deadline. Check district-specific wards and distinguish township boards from survey townships.
- Verify small screens, links, navigation history, source coverage, and separation from the ordinary site build. Keep publication on hold.

## January 8, 2027 review

Check out `review/local-boards-2027-01-08` in both `gage-county-gop-website` and `local-civic-reference` as sibling directories. Keep both branches separate from `main`. This checkpoint is for review only. The branch contents are visible on GitHub.

After the January 7 transition, verify the state senator, assessor, treasurer, supervisors and other county officials against current directories and oaths. Recheck school and township reorganizations, village minutes, the remaining Pickrell seat, and the Sohl and Wiese name matches. Keep a dated record of unresolved changes. Verify the recruiting email and official links before release. Publication requires separate approval.

## Run and maintain locally

Use Node 22+ and the adjacent Local Civic Reference checkout. Run `npm run preview:boards` and open [the board finder](http://127.0.0.1:4376/government.html#local-boards) or [the election guide](http://127.0.0.1:4376/committees.html#run-for-office). With the server running, `npm run check:boards` rebuilds and tests the preview. Reload after changes. The preview binds to loopback, skips the analytics loader, and lives in ignored `.local-boards/`. Ordinary `npm run check` uses `dist/` and needs no research files.

The preview reads the dated register and companion `local-seat-cycles-2026-12-22.json` from Local Civic Reference under `project-docs/review-materials/`. Keep evidence corrections there. The companion adds 2024 school contest sizes, ward groupings, county and city seats, term sources, and review decisions about incomplete rosters. The 2024 Blue Springs measure and 2026 at-large contest supersede the previous ward arrangement. Never use the number of known names as the number of seats. Keep the archived register, notes for internal review, and raw files out of public assets. The browser receives a limited HTML presentation. No approval to publish is implied.

### Board finder pattern

Use a native radio group and a place selector to separate similarly named boards. The default is County. County and Beatrice City each have a single board, so the place selector appears only for the other three board types. Each board has a stable hash such as `#village-pickrell`. Changing a control updates the current URL without adding each keystroke to history. Following a map result or seat link adds a history entry and brings the controls into view. The site matches the map’s district number to the reviewed school, without viewing the address or changing the workspace export. Recheck the result markup and the district-number join at each map refresh. Without JavaScript, an index and all 44 board sections remain available. The full roster, when supported, appears before election results. Keep conflicting names separate and leave withheld terms unconfirmed.

### Matching terms to seats

The election guide has one row per projected seat. Each end month comes from the regular cycle for that office, even when the holder is unknown. The register and reviewed supplement must support both the name and the term before showing someone against a seat. Terms assigned for one cycle cannot silently follow a changed name. The map provides supervisor and council names, area assignments, official directories, and supervisor contacts. The preview checks each name against the area in the reviewed supplement. On a mismatch, reconcile the roster and term instead of relying on list order.

The county and city profiles now own the existing supervisor, district, council, and ward anchors in the preview. The ordinary build still uses its standalone sections. Keep the senator and other county services separate. The 2028 guide shows 56 documented matches across 57 seats. Both live Beatrice lists agree after the December 7 transition. The mayor appears above the eight ward members and has a separate 2030 term. Council president is a leadership role, independent of the Ward 1 term. Recheck that role at reorganization.

The companion file adds source links for the November Southern roll call, December Lewiston and Tri County minutes, and January 2025 Crete reorganization. These supersede the limited roster evidence for this preview only. Keep the original dated packet intact. The follow-up records are in the sibling review folder `seat-review-2026-12-22` with a source and checksum manifest. The supplemental JSON records the seat matches. September roll calls corroborate continuing 2024 village terms. They predate December reorganization, so refresh against January rolls before release. Check the Sohl and Wiese name variants. Use the Beatrice school appointment vote and oath, and the Blue Springs vacancy declaration, appointment and December votes. Pickrell needs a named 2024 write-in canvass or a trustee term record. Both 2024 and 2026 have unassigned write-ins. Never treat a missing name as proof of a vacancy.

### Review before any release

Check January officer changes, unresolved terms, missing names, dated rosters, and actual election notices. This projection covers the board types in the register plus supervisors and three city councils. It does not cover every special district or office. Replace the draft dependency with a reviewed public export before introducing any production build path. Refresh the dated statement and recheck each official link and accessible label. Do not publish the preview folder.

### Local verification

The 41 existing site checks and eight preview checks passed. Chromium checks covered all 44 boards at widths from 320 to 1440 pixels, all nine school links, keyboard selection, address search and Back on desktop and mobile layouts, seat-to-board links, direct loading, the Get involved link, and a 320-pixel no-script index. Checked enlarged text at 640 pixels. These checks do not certify current service or replace official filing notices.

### December 22 sync with main

The review branch includes the public release at `3b1e4b0`. Keep the party participation guide and the preview’s candidate guide together on Get involved. The preview uses the board finder for county and Beatrice rosters. Its expandable district descriptions come from the same records as the public supervisor cards. The municipal, state and federal directories remain available below the finder.

All 45 site checks and 9 preview checks passed. The ordinary build matched the release files byte for byte. Browser checks covered the participation and candidate links, board selection, district descriptions, the school board link from an address search, Patti Quattromani’s listing and both January guest speakers. Recheck the Wymore roster and the January state and federal transitions alongside the local office review.

### December 23 sync with main

The review includes the public sitemap, photo descriptions and Facebook and Instagram links from `e7e6329`. The preview checks every government destination listed in the sitemap, including the supervisor and ward links that open inside the board finder.
