# AT Notice & MRG Lease (`at-kuendigung`)

An offline-first Austrian employment termination notice (**AngG § 20 / ABGB § 1159**) and residential lease termination (**MRG § 29**) calculator with a printable German formal notice letter (*Kündigungsschreiben*).

- **Region**: Austria (`AT`)
- **Languages**: Bilingual German (`de`) & English (`en`); falls back to English for other preferences.
- **Privacy**: 100% local in your browser. Zero uploads, zero external CDN dependencies.

## Features

- **Employment Notice (`AngG § 20 / ABGB § 1159`)**:
  - Employer termination notice scaled by completed years of service (`< 2y`: 6 weeks, `2–4y`: 2 months, `5–14y`: 3 months, `15–24y`: 4 months, `25+y`: 5 months).
  - Supports statutory **quarter-end** (*Quartalsende*) and contractual **15th or month-end** termination dates.
  - Employee termination (default **1 month to month-end**, with optional contractual 2/3/6-month and **probation month** § 19 (2) AngG toggles).
  - Both forward (Notice Receipt Date → Effective Exit Date) and reverse (Target Exit Date → Latest Notice Receipt Deadline) modes using DST-safe `Date.UTC()` math.
- **Residential Lease Termination (`MRG § 29`)**:
  - Fixed-term apartment lease (*Befristet*): computes the **1-year statutory lock-in** end date and **3-month notice to month-end** (*Monatsletzter*), warning when a planned notice falls inside the first year.
  - Open-ended MRG lease (3 months) and ABGB § 1116 exemption (1 month).
- **Printable Formal German Letter (`Kündigungsschreiben`)**:
  - Live preview with optional local-only sender/recipient fields, one-click sample loader, clipboard copy, and clean A4 print / PDF output (`@media print`).

## Development & Verification

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
