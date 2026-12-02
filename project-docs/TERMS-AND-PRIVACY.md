# Terms and privacy follow-up

## Brief and scope

The owner authorized a concise Terms page and distinct Analytics section in Privacy for the Nebraska county party website, with useful visitor choices within the existing experience. Authoritative public wording remains in `src/policies.json`, rendered through the existing policy-page template. Terms is linked from the secondary footer and included in the sitemap.

Terms explains the operator, informational purpose, changing information, responsible use, material ownership, external links/donations, participation limits, and contact options. It grants no blanket media license and invents no contribution, refund, tax, arbitration, class-waiver, liability-cap, or venue rules. It does not claim browsing constitutes agreement. Party documents and government sources retain their authority.

The Privacy control saves an on/off preference in local browser storage and reloads to apply future collection. No Google container loads when the saved choice is off, Global Privacy Control is true, or reading storage fails. GPC overrides a saved on preference. Write failures get a distinct error rather than a promise of persistence. Other tabs reload on a preference change. The choice does not delete prior data, control other providers, or change notice subscriptions. Clearing storage resets the preference; the default remains on when no off choice or GPC signal applies. No pop-up or geographic detection is introduced.

## Legal and source boundaries

Reviewed Nebraska Revised Statutes 87-1102 (including its specific nonprofit definition), 87-1103 (applicability/exclusions), and 87-1104 (information exemptions). The party's qualifying organizational/tax status was not independently established; no blanket nonprofit or political-party exemption is assumed. Nebraska location alone does not resolve every visitor's applicable law. No universal compliance or exemption claim is published, and an opt-out is not represented as satisfying any applicable prior-consent requirement.

Google's Analytics agreement section 7 requires Analytics/cookie/processing disclosure and consent where required by law. Privacy links directly to Google's partner-sites explanation and optional browser add-on. The preference gate blocks container loading, rather than relying solely on an externally configured Tag Manager trigger. The per-stream disable flag is also set during a preference change. External Tag Manager destinations remain account-managed.

Sources reviewed December 1, 2026:

- https://nebraskalegislature.gov/laws/statutes.php?statute=87-1102
- https://www.nebraskalegislature.gov/laws/statutes.php?statute=87-1103
- https://nebraskalegislature.gov/laws/statutes.php?statute=87-1104
- https://marketingplatform.google.com/about/analytics/terms/us/
- https://policies.google.com/technologies/partner-sites
- https://developers.google.com/tag-platform/security/guides/privacy

## Validation and review

All 32 build/service checks passed. New behavioral tests exercise off/on across simulated page loads, GPC priority, storage read/write failures, disable-before-reload, cross-tab changes, footer discoverability, policy rendering, and sitemap inclusion. Existing tests cover tracking exclusions, URL cleanup, local links/assets, semantic structure, calendars, voter-card boundaries, and contact-service behavior.

The writing specialist reviewed the actual structured wording and implementation and found no material changes necessary. These are source/VM checks, not a physical-browser or legal certification. Browser verification of the rendered control and network behavior remains necessary after deployment. No contact submission or donation is needed. Closing guidance review preserves source authority, presentation separation, the existing navigation hierarchy, and scoped privacy statements; no global rule change is proposed.
