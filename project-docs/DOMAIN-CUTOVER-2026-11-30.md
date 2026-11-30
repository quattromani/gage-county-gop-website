# Domain cutover, November 30, 2026

## Intent and current state

The owner authorized moving the revision onto the official domain while retaining repository-controlled GitHub Actions and GitHub Pages publishing. Registrar access is pending a team member's verification code. This supersedes the earlier preview-only restriction for this migration; no domain, Pages setting, or live DNS record has been changed during preparation.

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
