# Domain cutover, November 30, 2026

## Intent and current state

The owner authorized moving the revision onto the official domain while retaining repository-controlled GitHub Actions and GitHub Pages publishing. Production source and the website DNS switch are now applied. HTTPS certificate issuance and enforcement remain pending; this is not yet an unqualified launch clearance. The preparation observations below are historical, and the execution record at the end gives the delivery state.

Source: main at 588975b3dbfbe0da79cf18312fbf85665da06738. Latest Pages workflow succeeded. GitHub Pages uses the workflow publishing source, has no custom domain, and currently serves https://quattromani.github.io/gage-county-gop-website/. All 26 repository checks passed during this preflight. The previously created social graphic/caption remain untracked project material and are outside the website build.

Recommended public URL: https://www.gagecountygop.org/, preserving the existing www convention. Configure both apex and www so GitHub redirects the alternate host. Keep the domain registration and nameservers in place; change only records needed for website hosting and verification. Inspect the full provider zone before editing so unrelated verification, mail, and other service records remain intact.

## DNS snapshot

Read-only Google Public DNS over HTTPS observations on November 30. The local dig resolver timed out; it was not used as evidence of missing records.

| Name | Type | Current value | Observed TTL |
| --- | --- | --- | --- |
| @ | A | 198.49.23.145 | 14400 |
| @ | A | 198.185.159.145 | 14400 |
| @ | A | 198.185.159.144 | 14400 |
| @ | A | 198.49.23.144 | 14400 |
| www | CNAME | ext-sq.squarespace.com. | 14400 |
| @ | NS | ns-cloud-e1.googledomains.com. through ns-cloud-e4.googledomains.com. | 21600 |

No apex AAAA or MX answers were returned in this lookup. This is not a complete provider-zone export or a conclusion about email-service ownership. Save/export the full zone at cutover, including record types not listed here.

## Prepared sequence

1. Access the existing registrar/DNS account when authentication is available. Export or record the complete zone and current hosting settings. Review old public URLs and identify any compatibility routes needed.
2. Prepare the production source: publicBaseUrl, canonical/share URLs, intentional indexing rules, root-based 404 recovery, and any historical URL mappings. Preserve imported voter-card source and its scoped worker. Update preview-only operating documentation. Run the production build/checks before publishing.
3. Verify domain ownership with GitHub's account-level TXT record where available. Set the custom domain in the repository's Pages settings before pointing DNS to GitHub. This Actions-based site does not require a CNAME artifact; the Pages setting is the operative host assignment.
4. Replace the four Squarespace apex A records with GitHub Pages A records: 185.199.108.153, 185.199.109.153, 185.199.110.153, and 185.199.111.153. Replace www's CNAME with quattromani.github.io. Do not include the repository name in the CNAME. Add IPv6 only if intentionally configured with GitHub's current documented values.
5. Publish the checked production revision. Verify DNS results, certificate issuance and HTTPS enforcement, apex/www redirects, homepage and deep routes, downloads, contact-form behavior, and a nested missing URL through the real domain. Recheck share-image URLs and existing-client behavior. Do not submit real contact data or make donations solely for testing.
6. Keep the old Squarespace hosting available until the new host is verified and cached DNS answers have had time to expire. Do not cancel registration, email, or subscriptions as part of a DNS edit.

Use the currently applicable GitHub documentation at execution time: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site. Existing 14400-second answers can remain cached for four hours; GitHub documents that propagation can take up to 24 hours. Certificate readiness is a separate check.

## Recovery

Before editing, preserve the full provider-zone snapshot. If the custom-domain delivery fails and cannot promptly be corrected, restore the exact original website DNS records above, retaining unrelated records. Source rollback alone does not reverse a DNS or Pages setting change. Coordinate the custom-domain assignment and production base URL with any rollback; verify the recovered live host instead of assuming a successful DNS save restored it.

## Pending access

Registrar authentication became available. The complete visible zone was recorded in review/domain-cutover-2026-11-30/dns-before.json and dns-before.png. The Squarespace website preset also contains an apex HTTPS record pointing at its four IPv4 addresses; remove it with that preset during the switch. Domain Connect and the SPF/DMARC/DKIM email-security preset will be retained.

The prepared production revision passes all 28 checks. It sets the official base URL, canonical/share URLs and main-site indexing, generates robots.txt/sitemap.xml, roots 404 recovery at the domain, and updates only the imported publication URL metadata. src/legacy-routes.json preserves 22 captured former addresses. Equivalent destinations use static refresh/fallback navigation (not HTTP 301); state, city/village and school-board paths have explicit review notices. The retired cart remains a real 404. No private contact backend or candidate facts changed. Hosting/DNS changes and post-release verification follow below.

## Execution and verification

Production source commit: `1b1db6f95ff1129eef10cad4061b1534100963b8`. GitHub Actions run `46487517871` succeeded, including all 28 repository checks and the Pages deployment. The Pages custom domain is `www.gagecountygop.org`; its assignment was set before the DNS change. This Actions deployment does not depend on a CNAME artifact.

Squarespace required repeated email authentication during editing. The complete website preset was replaced, including its obsolete apex HTTPS record. The saved website records are:

| Type | Name | Value | TTL |
| --- | --- | --- | --- |
| A | @ | 185.199.108.153 | 30 minutes |
| A | @ | 185.199.109.153 | 30 minutes |
| A | @ | 185.199.110.153 | 30 minutes |
| A | @ | 185.199.111.153 | 30 minutes |
| CNAME | www | quattromani.github.io | 30 minutes |

The provider UI confirmed all five records together. Domain Connect and the SPF, DMARC and DKIM security records were preserved. Registration, nameservers, privacy, domain lock, renewal settings, and the old Squarespace subscription were not changed.

At 19:20 UTC (1:20 p.m. Central), Google Public DNS returned the four new A addresses, the correct www CNAME, the original nameservers/security records, and no obsolete apex HTTPS or AAAA answer. Cloudflare independently returned the correct www CNAME. See `review/domain-cutover-2026-11-30/dns-after.json` for the structured observation. Former answers can still be cached for their original four-hour TTL; the new 30-minute TTL does not shorten those existing caches.

HTTP checks through the official domain verified Home, Events, Get involved, Government, Updates, Privacy, Accessibility, and the historical voter card. Canonical URLs use the official HTTPS host; normal pages allow indexing, while the historical voter card, legacy aliases and 404 retain their intentional exclusions. Representative old addresses have the correct static navigation or review notice. A nested unknown address returned HTTP 404 with no canonical. Robots and sitemap returned 200. See `http-smoke-check.json` in the same evidence directory.

All 38 checked local assets/downloads referenced by Home, Events and the voter card returned 200 with bytes matching the production build. Calendar and PDF responses had the expected `text/calendar` and `application/pdf` types. See `asset-check.json`.

### Remaining HTTPS gate

GitHub's domain-health response still reported the previous www destination, despite the correct provider records and Google/Cloudflare results. HTTPS requests failed hostname validation, and the Pages API reported no certificate and HTTPS enforcement off. Following GitHub's documented certificate troubleshooting procedure, the custom-domain assignment was removed and immediately restored once to restart provisioning after the DNS switch. The intended assignment was confirmed restored. No certificate validation was bypassed.

Wait for GitHub's resolver/certificate state to catch up. Then verify a valid certificate for both hosts, enable `https_enforced`, and check HTTP/apex redirects to `https://www.gagecountygop.org/`. Verify the contact modal and a clearly marked synthetic request through the secure production origin, along with representative desktop/phone views, legacy routing and nested 404 recovery. Do not treat successful HTTP delivery as successful HTTPS launch. Do not cancel old hosting or change the correct DNS records merely because an external resolver retains an older answer.
