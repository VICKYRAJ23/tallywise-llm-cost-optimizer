# Tallywise

[Live calculator](https://tallywise-llm-cost-optimizer.onrender.com/) · [24-second screenshot walkthrough](demo.mp4) · [CI](https://github.com/VICKYRAJ23/tallywise-llm-cost-optimizer/actions)

Tallywise helps an engineering lead compare API costs before changing models. Enter monthly workload volumes, choose a quality floor and compare model replacement with routing, batching and caching.

## Run

Use Node 24. Run `npm ci` then `npm start` and open http://127.0.0.1:3030. Manual estimates work without any key. The prefilled example is synthetic. Run `npm test`, `npm run lint` and `npm run typecheck`. With the server running and no API keys configured, run `node smoke.mjs`.

To deploy, use a single Node 24 service with a persistent volume. Set HOST to 0.0.0.0, PORT to the assigned port, DB_PATH to a writable path on the volume, and PUBLIC_URL to the HTTPS origin without a trailing slash. Run npm ci at build time and npm start at launch. Set OPENAI_API_KEY for intake and RESEND_API_KEY plus FROM for email only after verifying the sender domain. Use a dedicated, capped API project. Never commit secrets. Enable proxy-level request limits before external use.

## Decisions

1. Keep manual entry functional during an AI outage. The server validates suggested fields and the visitor can change them before calculation.
2. Prefer a conservative estimate over stacking cache and batch discounts on one request.
3. Use one process with SQLite for simple durable storage. Multiple replicas would need a shared database and shared rate counters.
4. Keep lead records separate from public numeric inputs. Anyone with a link can see the workload, so share only non-confidential inputs.
5. Compare full replacement and partial routing as alternatives. The fixed 30% routing share is a sensitivity test that needs a workload-specific evaluation.

## Preview

[Desktop](estimate.png) · [Comparison](comparison.png) · [Mobile](mobile.png)

The free preview may sleep when idle. Manual comparison and portable public reports work without keys. Transactional email and live LLM intake are disabled in the preview. The price snapshot and task tiers require final release review.

## Deployment configuration

Use Node 24 and set DATABASE_URL to a private PostgreSQL connection for durable quotas and contact records on Render. The service creates its own tables. Without that URL the Render preview uses portable report links and disables lead submission, remote AI and email. With storage but no email provider it can record explicitly requested follow-ups. Configure FROM and RESEND_API_KEY for transactional delivery and OPENAI_API_KEY for server extraction. No keys are required for the installed browser model or basic monthly parser. Check /capabilities for feature flags. Credentials belong only in hosting environment settings.
