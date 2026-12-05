# Shared Support Page Template Integration

Status: integrated into `main` and aligned with shared template **1.1.0**.

## Architecture

- This project keeps a complete, self-contained copy of Support Page Template **1.1.0** under `support/`.
- No runtime CSS or JavaScript is loaded from the template repository.
- Project-specific navigation lives in `support/config.js`.
- The four shared payment methods live in `support/payments.js`.
- The four QR assets in this repository remain byte-identical to the canonical template assets. Existing filenames are retained and referenced by the local payment configuration.

## Local configuration contract

- `config.js` contains only the project return URL.
- `payments.js` contains the four shared payment methods: PayPal, 中國信託商業銀行, 臺灣銀行, 中華郵政.
- PayPal retains the fixed, confirmed HTTPS payment URL.
- The existing QR files are not rewritten, recompressed, or replaced.

## Security and privacy

- Static-only; no backend, database, payment API, analytics, trackers, external fonts, or third-party runtime assets.
- Payment is voluntary and does not gate existing free functionality.
- Do not add recipient names, account numbers, credentials, or transaction data to page text.
- Keep safe external-link attributes and meaningful QR alt text.
- Do not change payment destinations or QR files without owner approval.

## Validation

- Canonical template version: **1.1.0**.
- Existing QR asset blob SHAs were previously verified byte-identical to the canonical template assets.
- The owner completed visual acceptance and QR scan verification for the canonical assets.
- Recheck the project GitHub Pages URL, relative navigation, responsive layout, and payment switching after deployment.

## Scope

This maintenance update aligns the version marker and project configuration with template 1.1.0. It does not modify application functionality, release packages, installer files, payment destinations, or QR assets.
