# Checks

Run npm test on Node 24. All 14 cases live in cost.test.mjs. The cost cases cover base spend, full replacement, batch exclusion of cache, partial batching, zero requests, routing, committed capacity, negative token counts, invalid batch share and savings reconciliation. Intake cases reject unknown model names, invented inference keys and string counts, and remove unrecognised private metadata.

Run node smoke.mjs against the local server with AI disabled. It creates a synthetic report, loads HTML, JSON and PNG, checks for a leaked email and expects the AI fallback. It never sends mail.

Manual browser checks covered a second workload, reopening a report and the 390-pixel viewport. They did not test external delivery.
links.test.mjs exercises twelve-row portable snapshots, exclusion of private fields and malformed payload rejection. cost.test.mjs also checks that a below-floor model cannot win on price. Run npm test.

providers.test.mjs uses injected offline stubs to check mandatory inference metadata, stripping of extra fields, service outages, email payload and delivery failure. Run npm test. No provider is contacted.

local.test.mjs covers two-workload parsing, numeric units, missing monthly counts, on-device model cleanup and review metadata. store.test.mjs exercises concurrent quotas, re-opening storage, rollover and lead recording on SQLite and optionally PostgreSQL. Run npm test. CI uses a disposable PostgreSQL 16 service. TEST_DATABASE_URL must only point at a dedicated test database.
