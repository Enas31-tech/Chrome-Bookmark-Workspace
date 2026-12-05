# Shared Support Page Template Integration

Status: integrated on `feat/support-template-integration`; this PR remains a draft.

## Architecture

- This project keeps a complete, self-contained copy of Support Page Template **1.0.9** under `support/`.
- No runtime CSS or JavaScript is loaded from the template repository.
- Project-specific copy and the return link live in `support/config.js`.
- The four shared payment methods live in `support/payments.js`.
- All four original QR images already in this repository were compared with the canonical template assets by GitHub blob SHA; all four are byte-identical. Existing filenames are retained and referenced by the local payment configuration.
- The owner has completed the template page acceptance and QR scan verification.

## Local configuration contract

`config.js` contains project-specific fields:
- `projectName`
- `homeUrl`
- `intro`
- `footerText`

`payments.js` contains the four shared payment methods:
- PayPal
- 中國信託商業銀行
- 臺灣銀行
- 中華郵政

Each payment entry uses `enabled`, `type`, `name`, and a local `image` path. PayPal also retains the fixed, confirmed HTTPS payment URL. The existing QR files are not rewritten, recompressed, or replaced.

## Security and privacy

- Static-only; no backend, database, payment API, analytics, trackers, external fonts, or third-party runtime assets.
- Payment is voluntary and does not gate existing free functionality.
- Do not add recipient names, account numbers, credentials, or transaction data to page text.
- Keep safe external-link attributes and meaningful QR alt text.
- Do not change payment destinations or QR files without owner approval.

## Validation

- Canonical template version: `1.0.9`.
- The four local QR asset blob SHAs match the four canonical template QR assets.
- Owner-side visual acceptance and QR scan verification are complete for the canonical assets.
- After this PR is deployed, verify the project-specific GitHub Pages URL, relative navigation, responsive layout, and payment switching.

## Scope

This integration changes only the support-page files, this migration note, and the README support description on the feature branch. It does not modify application functionality, release packages, installer files, or `main`.
