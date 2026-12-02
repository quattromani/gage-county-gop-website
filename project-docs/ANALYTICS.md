# Website analytics

The owner requested Google Analytics for the informational website and supplied the installation container and web-stream details on December 1, 2026. `src/analytics.json` is the authoritative configuration. `src/analytics.js` initializes the supplied Google container using Google's current unified tag format. Destinations are managed in Google's interface; there is no deprecated in-page `gtag('config')` call and no second independent Analytics installation.

The build includes the initializer once on the 13 main pages. It does not tag the historical voter card, legacy compatibility routes, or 404 page. The runtime only loads Google on the secure canonical production host, so local previews remain untracked. It queues disabled advertising signals and ad personalization before loading Google and supplies page/referrer URLs without query strings or fragments. It does not access contact-form fields or send custom signup events. Tag Manager changes and enhanced-measurement settings remain external configuration and must be reviewed independently; the container ID alone does not verify delivery to the intended Analytics stream.

In the web stream, use the Enhanced measurement gear to disable Form interactions for this informational-site setup. Retain ordinary page/engagement measurements as needed. Do not configure user IDs, contact-field collection, advertising audiences, or extra tags as part of this change. The privacy notice discloses Analytics, Google Tag Manager, and analytics cookies. This implementation does not claim universal consent-law compliance or infer the visitor's jurisdiction.

Run `npm run check` before publication. The regression checks cover tag placement, exclusion from historical/recovery pages and previews, and URL redaction. After the Pages deployment succeeds, use View tag instructions > Test installation, or Google Tag Assistant, against `https://www.gagecountygop.org/`. Confirm a request/event reaches the intended GA4 measurement ID and check Analytics Realtime while visiting Home and Events. A detected container is not proof of Analytics receipt. Blocking extensions or browser privacy settings can prevent collection; do not bypass a visitor's settings.

Source instructions verified December 1, 2026:

- https://developers.google.com/tag-platform/gtagjs
- https://developers.google.com/analytics/devguides/collection/ga4/reference/config
- https://support.google.com/analytics/answer/9216061

The owner confirmed Form interactions was turned off. All 30 repository checks passed, including Analytics placement, production-only loading, and URL-redaction checks. Deployment and collection verification remain pending. No contact submission or donation is needed for the installation test.
