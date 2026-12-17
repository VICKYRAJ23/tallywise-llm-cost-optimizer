# Development retrospective · December 17

These are interim engineering notes written by Codex. The applicant's final reflection and ratings remain open.

## 1. What was the hardest bug?

The first version of the calculator let an inexpensive model win even when it missed the selected quality requirement. The shortlist looked correct because the filter already checked task tiers. The failure happened after sorting. To protect an already efficient user from an expensive recommendation, the comparison kept the current model whenever its discounted cost was lower than the first qualifying alternative. That fallback skipped the quality check.

A small regression case makes the issue reproducible. Model B costs $4 per month and has tier one for chat. Model A costs $20 and has tier three. Requesting tier three must return A and show an extra $192 per year. Keeping B would wrongly promise that the requirement could be met for $4.

The fix checks eligibility before allowing the current model to win or serve the harder part of a routed workload. It also distinguishes an annual cost increase from a saving in the headline. The regression test now covers both the selected model and the signed annual change.

## 2. Which decision changed?

The local design gave every report a random identifier and stored its workload in SQLite. That made the URL short and kept token counts out of request paths. It also introduced an assumption that the server would retain its database after a restart. The free Render instance does not offer a persistent disk. A reviewer opening a link after a rebuild could lose the report.

The hosted version instead compresses an ordered list of public fields into the URL. Opening it reconstructs the workload and validates all fields before running the calculator. A twelve-workload test checks the round trip. A second test compares links made with and without extra email and company fields. They must be identical.

The trade-off is important. Anyone with the URL can recover the figures, including services that log request paths. A link can be edited and the estimate changes when prices are revised. It is a reproducible input scenario, not a signed historical invoice. Private lead data still needs separate durable storage.

## 3. How did intake change?

There is no live model transcript yet. The useful evidence so far comes from exercising the validation boundary with synthetic responses. Consider the description “We process 10k chats each month, usually a short reply.” This gives a scale and task but leaves the exact model, token counts and quality target unspecified. A response containing the literal string “10k” in the requests field fails validation. The expected representation is the number 10000. An invented model name also fails even when every other field is valid.

The prompt enumerates supported names and asks for an array of inferred fields. The interface allows users to review the result before calculating. The server rejects unknown inference keys, so a fabricated field such as email cannot be highlighted or carried into a report.

A remaining weakness is that the common validator permits missing inference metadata for manual entry. A live intake trial should check ambiguous quantities, mixed daily and monthly volumes and omitted model names. An AI-specific schema should reject unmarked assumptions wherever they can be detected. These are proposed experiments and do not establish observed model accuracy.

## 4. How was AI used?

OpenAI Codex generated substantial portions of the implementation, tests, project documentation, commercial assumptions and walkthrough. It also operated the browser to publish the repository and configure the free deployment. The applicant authorized this work. The scope of that assistance matters when assessing independent engineering experience.

One incorrect decision in the generated code was the price-first fallback described above. Reviewing the control flow against the quality requirement exposed it. A two-model example now protects the corrected behavior. The model used for product intake has a much narrower job. It can suggest workload data but cannot supply a price or calculate savings. The same deterministic estimator runs for manual and AI-assisted inputs.

Several things require independent evidence. A generated customer quote would be worthless for discovery. Commercial projections are hypotheses, the illustrative landing-page quote is labelled fictional, and informal quality tiers still need benchmark evidence. The automated checks establish behavior for their fixtures. They do not verify a provider invoice, prove email delivery or establish what a real customer would buy.

## 5. What remains before the applicant's self-rating?

The applicant should assign the five scores after reviewing the work and the interview findings. The following evidence is available for that review.

- Discipline. The Git history records one development date so far. More commits today would leave that number unchanged.
- Code quality. Unit tests cover arithmetic, quality thresholds, malformed intake and report serialization. Type checking currently covers the cost module. Broader type coverage would improve confidence at the server boundary.
- Design sense. The estimate is visible before contact information is requested. The mobile view and desktop comparison have screenshots. The first external usability sessions are still pending.
- Problem-solving. Portable reports address the free host's filesystem limitation. Durable lead storage and a persistent daily quota still need a production backend.
- Product thinking. The launch plan identifies a buyer, a trigger and a measurable acquisition funnel. Its conversion assumptions have yet to be tested against real conversations.

This evidence should be revisited after the remaining development days. Assigning personal scores on the applicant's behalf would obscure which judgments they can defend in an interview.
