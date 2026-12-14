# Referral intake: test judgment beyond the worked example

**Position:** Asclepius is a synthetic practice and scoring tool for referral intake, not another electronic record system or a simulator that predicts clinical care. It should help an educator use the same cases and rubric with different teaching methods, then see which filing and handoff mistakes remain.

## What current public projects changed

| Public GitHub project | What is documented | What changes for Asclepius |
| --- | --- | --- |
| OpenEMR | Its **8.6.0 development documentation**, not evidence of a generally deployed release, describes referral tasks, worked examples, re-sending, and opening a different recipient’s task when a referral is redirected.[1] | An open or closed task and a referral ID are not sufficient to teach current-route handling. Include a letter citing the correct request but an earlier routing task. Keep it available for review without silently clearing the current queue. |
| OpenEMR Direct messaging | A matched reply does not automatically complete the referral: it can be a question or a refusal. The documented confirmation path has further conditions.[2] | Don’t build a second production referral inbox. Test whether learners distinguish report, clarification and decline, and whether they can identify who owns the next administrative step. Do not claim our cases simulate OpenEMR’s behavior. |
| Synthea | Generates realistic but fictional patient records in multiple formats.[3] | More synthetic chart data is not the primary product. Author compact packets that isolate one coordination ambiguity at a time. Synthetic data generation is complementary. |
| HAPI FHIR | Provides a Java API for FHIR clients and servers.[4] | Keep interoperability code separate from the learning outcome. No live FHIR connector, clinical validation, or medication rule changes are needed for this redesign. |

## What the implementation measures

The app presents seven cases separate from Maya’s walkthrough. The learner chooses the queue disposition, the next owner, and the decisive record. A separate practice letter gives feedback without scoring; the seven-packet set gives no feedback until submission. The browser shows aggregate counts and feedback. Use **Inspect my choices** to compare each answer with its assessment. The rubric counts unsupported report receipts, missed supported receipts, wrong next owners and wrong evidence separately. For example, a correct owner does not excuse incorrectly recording receipt. Recording an actual report never asserts that care occurred; one positive-control letter explicitly says the visit did not happen.

The browser and CLI use the same scorer. No logins, personal data, free-text answers, uploads, external system calls, or clinical decisions. The interactive review needs no files. A static website is transparent by design: someone who reads the source or has already submitted can know the targets. This is a practice exercise and a portable rubric, **not a secure or credentialing exam**.

```sh
node --experimental-strip-types scripts/referral-transfer.ts
node --experimental-strip-types scripts/referral-transfer.ts --score asclepius-referral-choices.json
```

The first command exports the cases and standardized choice labels, without target fields. The second accepts a local answer file with the same version and a `responses` array. Missing responses remain unobserved. Duplicate, unknown, malformed and free-text response rows fail validation; nothing is uploaded. The bundled choices can be captured independently of the browser, which makes a desk-guide arm possible without building another product interface.

## Compare two groups

An education lead has one session to coach the intake team. [Compare three fictional examples](https://safetymp.github.io/Asclepius/referral-training/compare/) and decide what to rehearse.

- **Same score.** Each group gets all three choices right on 12 of 14 attempts at individual packets. The desk guide group records two unsupported receipts in 12 chances. The walkthrough group misses both packets that call for recording receipt.
- **Missing reports.** Remove the report packet from the walkthrough responses. Only six packets remain shared. The missed-report row has no opportunities in either group. Recover missing choices before comparing that outcome.
- **Unequal groups.** A third walkthrough attempt gets all seven right. Two misses now occur in three report opportunities. Counts alone hide this difference.

Select **Review early filings** and **Review missed reports** to see the two coaching needs and their denominators. These examples are constructed to expose differences in coverage. Their results say nothing about which method works better. A [Moodle responses report](https://docs.moodle.org/501/en/Quiz_results) plus a worksheet can answer the same question if the worksheet matches packets across groups and separates the two error types.

### Run a local comparison

Use `npm run referral -- --help` to list modes. Try
`npm run --silent referral -- --example same`, then change `same` to `missing`
or `unequal`. These modes run the same scorer as the educator view without
reading files. The [library example](../../README.md#use-the-scoring-library-and-cli)
shows the equivalent call from a Node program.

Use Node.js 22.23 or later. This separate command takes independently prepared fictional responses. Use the version from the case list above and a `responses` array of entries containing `id`, `disposition`, `owner` and `evidence` from its allowed codes. Keep the JSON files in a private directory outside the checkout. Use generic file names. Never add names, identifiers or clinical data. From the checkout, replace the paths below with your local choices files.

```sh
node --experimental-strip-types scripts/referral-transfer.ts \
  --compare ../practice/guide-1.json ../practice/guide-2.json \
  --against ../practice/walkthrough-1.json ../practice/walkthrough-2.json
```

The command takes 1–50 files per group, each up to 16,000 bytes. It accepts only the supported exercise version, re-scores every row and rejects duplicate file references in one run. It cannot tell whether separate copies represent the same person or attempt. The educator must check independence and group assignment. Incomplete responses can come from the desk guide arm. Use an empty response list to record a completely missing attempt. A file left out entirely is invisible to this calculation.

The output contains counts, version and shared coverage. It omits paths, packet IDs, choices and feedback. A small group can still reveal individual performance. Keep results private.

1. Compare `answered` with `assigned` for original coverage. Every attempt must have answered a packet for it to count for either group. `coverage` is `complete`, `partial` or `none`. Even one incomplete attempt can remove an entire packet.
2. Divide `unsupportedReceipts` by `nonReportOpportunities`, and `missedReceipts` by `reportOpportunities`. A repeated delivery already recorded is an opportunity to avoid a new filing. A zero denominator means unobserved. Do not report a zero error rate.
3. Divide each remaining measure by `included`, the number of attempts times the shared packet count. An error in one packet can affect several measures. Counts are descriptive and never select a winner.

## Credible baseline: a one-page desk guide

Use this as a **synthetic exercise guide**, not hospital policy:

1. Identify the exact request and the current receiving task. If a letter has no authoritative link, keep both follow-up items visible and ask the coordinator for a match. If it concerns an old recipient, preserve its link and ask the routing team to review the difference.
2. Inspect the kind of reply. A completion flag, question, or refusal is not the expected report. If the current recipient declined, send it to routing review rather than claiming the transfer happened. A duplicate delivery with the same document ID and version does not need a second filing.
3. When the packet establishes a new report for the current route, record receipt and pass the letter to the referring clinician for review. Do not infer attendance, treatment, or completion of care from that administrative step.

## What would establish an advantage?

No human comparison was run. Give one group the guide and the other Maya’s interactive walkthrough with comparable orientation time. Present the same unseen task inputs and choice labels, without allowing either group to inspect answers during the task. If learners could already have seen the public packets, prepare equivalent nonpublic packets before claiming delayed transfer. Score blind to teaching method. Measure unsupported receipts, missed supported receipts, ownership/reasoning errors, time and mentor burden; check retention later with new cases. Treat the guide as the default if the interactive workflow does not materially reduce errors or effort. No claim about clinical performance follows from this exercise.

## Sources

[1] https://github.com/openemr/openemr/blob/354f24fe25e0a76090f03de1e064755061dcb6d9/Documentation/REFERRAL_WORKFLOWS.md — openemr pinned 354f24fe25
    > "Applies to OpenEMR 8.6.0 (development)."
    > "The new recipient gets a Task, under the conditions in"
[2] https://github.com/openemr/openemr/blob/354f24fe25e0a76090f03de1e064755061dcb6d9/Documentation/Direct_Messaging_README.txt — direct pinned 354f24fe25
    > "A matched reply never completes the referral on its own, since it may be a question or a refusal."
[3] https://github.com/synthetichealth/synthea/blob/0857400eacbbecc5a67c7d05740efa227d22db39/README.md — synthea pinned 0857400eac
    > "The goal is to output synthetic, realistic (but not real), patient data and associated health records in a variety of formats."
[4] https://github.com/hapifhir/hapi-fhir/blob/5242353290434f5574c0b27d4a225284666bbc85/README.md — hapi pinned 5242353290
    > "Java API for HL7 FHIR Clients and Servers"
