# Shared Support Page Template Integration

Status: preparation only. This document does not change the live support page or enable/disable any payment method.

## Target architecture

- The canonical HTML, CSS, JavaScript, configuration schema, and validation scripts will live in the separate `Enas31-tech/Support-Page-Template` repository.
- This repository will retain a self-contained, version-pinned copy under `support/` so its GitHub Pages deployment does not depend on runtime requests to another repository.
- Project-specific text, return URL, payment methods, recipient labels, and QR asset paths remain local configuration.
- Template updates are reviewed and copied from a tagged template release; no unpinned remote CSS/JS imports.

## Existing payment methods to preserve for owner verification

- PayPal support page and existing PayPal QR image.
- CTBC (822) transfer QR image.
- Bank of Taiwan (004) transfer QR image.
- Chunghwa Post (700) transfer QR image.

Existing assets are not proof that the QR payload, recipient, or account details are still correct. Keep the current payment presentation unchanged until the owner verifies each recipient and scans each QR with the relevant official app.

## Required configuration contract

Each method must have a stable `id`, display name, optional detail, local image path, `enabled` boolean, and verified public recipient label. A method is renderable only when it is explicitly enabled, its recipient label is non-empty, and its local image successfully loads. Never synthesize or replace a QR image.

## Security and privacy

- Static-only; no backend, payment API, analytics, trackers, external fonts, or third-party runtime assets.
- Do not publish private account credentials, transaction history, or unnecessary personal data.
- Payment remains voluntary and does not gate existing free functionality.
- Use safe external-link attributes and meaningful QR alt text.
- Test mobile layout, keyboard focus, image loading, relative asset paths, and the deployed Pages URL.

## Scope boundary

This preparation PR does not replace the existing `support/index.html`, alter payment destinations, activate payment methods, or touch application functionality. Actual template adoption will be a separate reviewed change after the canonical template repository exists.
