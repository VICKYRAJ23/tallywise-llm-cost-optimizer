# Architecture

    Browser form ── optional description ──> Node intake ──> OpenAI
          ↑                                        │
          └──────── reviewed JSON <── validator ────┘
          │
          ├── local estimate + model catalogue
          ├── validated public workload ──> SQLite reports ──> HTML + PNG
          └── optional contact information ──> Resend + SQLite leads

Vanilla JavaScript keeps the calculator small and lets the browser and server run the same ES modules without a build. TypeScript checks the calculation module through checkJs. Runtime validation is required at both trust boundaries because types alone cannot validate network input.

Descriptions are limited to 1,600 characters with 1,600 output tokens and a 12-second timeout. A persistent UTC counter permits 50 attempts per day, including failures. At $0.10 per million input tokens and $0.50 per million output tokens, even 10,000 input tokens per call would cost $0.09 a day with those limits. That estimate assumes the configured price snapshot. Configure a provider-side budget before enabling paid use. Requests also share a 12/minute socket-IP limit. Behind a proxy that address can be shared, so move enforcement to the trusted edge rather than accepting arbitrary forwarded headers.

At 10,000 reports per day, move reports to managed Postgres, set expiration windows, cache preview images, move delivery to an idempotent queue and use atomic shared daily spend reservations. The current code recomputes saved results with the installed catalogue. Pin a catalogue revision to each future report for repeatable historical comparisons.

## Free Render preview

Render uses compressed versioned public URLs instead of SQLite report IDs. Links disclose workload data and estimates are recalculated at current catalogue rates. Decoding limits compressed length and expanded bytes, then validates the entire array. Public URLs are editable. The free instance has transient local storage, so leave provider credentials unset until durable lead and quota storage are configured. Never rely on a transient counter for a paid key.

## Storage and intake revision

PostgreSQL uses a single conditional upsert per reservation. Limits apply before provider calls, including failed attempts. Expired windows and contact rows over 30 days old are removed on the next hourly cleanup triggered by a request. A lead is recorded before delivery with pending, accepted, failed or interest-only status. An accepted message still requires inbox verification. No contact detail goes into the report URL.

An installed browser LanguageModel can perform extraction without a server API call. No model download is initiated. A 12-second abort signal limits the session. The server path is gated by persistent storage on Render. Basic monthly parsing is explicitly labelled and the user reviews all inferred fields before calculation.
