# Trainer’s guide to referral handoffs

**NOT_FOR_CLINICAL_USE.** All people and records are fictional.

## Run a shift

Ask the learner to [take the Willow desk](https://safetymp.github.io/Asclepius/).
A fictional chat retells Maya Chen’s three incoming documents in the voice of Cedar’s specialist team. The clock advances with each decision. Open **Earlier decisions this shift** to recall choices and corrections. Each choice shows what work would
move to the next shift and who would own it. Correcting a choice keeps the next
checkpoint comparable for everyone. The original answer stays in the coaching
note. All choices stay in the browser. Reloading or replaying clears the attempt.

| Message | What to ask | What the teaching rule supports |
| --- | --- | --- |
| 10:16 · November 13 referral | What was completed? | The coordination handoff. Keep tracking the written report. |
| 10:24 · Earlier referral | Which request is on the letter? | An earlier referral for Maya. The current request stays on the list. |
| 15:40 · November 13 referral | What can a letter establish? | Receipt of the current report. Send it for review even though the appointment did not take place. |

The comparison replays all three checkpoints through the [same filing rule](../../web/src/app/referral-review/shift.tsx).
Filing every message yields two unsupported receipts. Waiting for a completed visit misses the one
matching report. These are separate opportunities for error on one fictional request. They do
not represent actual phone calls, lost cases, minutes saved or clinical outcomes.

## Can the learner handle a new referral?

Choose **Try a new referral**. Harbor Clinic sends two signed reports about
Nora Bell in random order. Match each letter to a request and choose a queue
action independently. No feedback appears until both are complete. The February 8
letter belongs to the older request. The February 18 report matches the open
request despite the missed visit. Recording it leaves follow-up with Willow’s
clinician. Retrying keeps the first scores visible. These are public practice
cases, unsuitable for certifying a learner or reducing supervision on their own.

As supervisor, choose an approach and adjust the cohort, mentor minutes,
learner minutes and setup hours. The illustrative baseline uses 30 learner
minutes plus 20 mentor minutes per person. At 24 learners the pilot uses
25 plus 10 minutes each and six hours of preparation. Both take 20 hours.
Raise the mentor input to 15 minutes and the pilot needs 22 hours.
A real evaluation would compare error types, delayed retention and staff
time on new cases. These assumptions establish no learning benefit.

**Technical · Test the filing rule** changes a copy of Cedar’s current message
or its last message after the shift. Switch the document type and request to
see the receipt decision and next owner change. Restore the original or
return to the shift. Your business choices remain unchanged.

## Choose a separate exercise

These optional exercises have separate controls and scores. If the learner filed early, [compare both letters](https://safetymp.github.io/Asclepius/referral-review/)
and ask them to point to the request that each cites. If the learner missed the report,
ask what was received and what is still unknown about the visit. Then use the
[seven independent practice cases](REFERRAL_TRANSFER.md) for a new attempt.

[Moodle’s quiz responses](https://github.com/moodle/moodle/tree/main/public/mod/quiz/report/responses)
and [H5P Branching Scenario](https://github.com/h5p/h5p-branching-scenario) are options for teams building
their own exercises. Asclepius supplies the referral cases, two error counts with different
denominators, and matched group comparisons out of the box. Its public answers make it unsuitable
for certification.

## Source journeys


The [public study](https://safetymp.github.io/Asclepius/) uses Maya’s authored referral snapshot and hypothetical incoming letters. The teaching core also includes Alex’s routine follow-up. Each fixture set contains nine fictional records. **NOT_FOR_CLINICAL_USE.**

## Alex: a routine follow-up

Alex Morgan visits Willow Teaching Clinic with Jordan Lee on November 12, 2026.
The story explains why a visit and its information are represented as separate,
linked records.

| Stage | Explore | What to notice |
| --- | --- | --- |
| Check-in | Patient, Practitioner, Organization, Encounter | The visit connects the person, participating team member, setting, and time. |
| Assessment | Observation, Condition, AllergyIntolerance | A measurement, a recorded concern, and a reported allergy describe different things. Their references preserve the same person and visit context. |
| Follow-up | DiagnosticReport, MedicationRequest | The report links to its source measurement. The draft medication request illustrates a proposed action; it does not show dispensing or use. |

The source records are in [`web/src/lib/examples.ts`](../../web/src/lib/examples.ts).

## Maya: a referral and handoff

Maya Chen’s fictional referral moves from Willow’s referring team, represented by
Sam Rivera, to Cedar’s receiving team, represented by Taylor Brooks. The snapshot
spans November 13–14, 2026 and separates the original visit, the request, the
coordination task, and the planned receiving visit.

| Stage | Owner shown | What to notice |
| --- | --- | --- |
| Referral | Referring team · Willow | The ServiceRequest points to Maya, Sam, and the original visit. Cedar is the intended receiving team. |
| Team review | Receiving team · Cedar | Taylor is associated with the planned receiving visit. Naming a team and a participant does not establish that care occurred. |
| Handoff | Coordination owner · Cedar | The Task records completed coordination and links to the request and planned receiving visit. |

The three statuses have different meanings:

| Record | Snapshot status | Meaning in this example |
| --- | --- | --- |
| ServiceRequest | `active` | The request remains active; the requested service is not recorded as completed. |
| Task | `completed` | Cedar’s coordination task is complete. |
| Receiving Encounter | `planned` | The receiving visit is planned; completed care is not recorded. |

A completed Task is not completed care. The story does not verify real receipt,
clinical appropriateness, or a completed visit. Its organizations, practitioners,
and encounters have distinct identities even when their resource types match.

The source records are in [`web/src/lib/referral-examples.ts`](../../web/src/lib/referral-examples.ts).

## Trace the evidence

In [Compare letters](https://safetymp.github.io/Asclepius/referral-review/), open **Inspect the three source records** and choose **Inspect Task** to carry Cedar’s coordination record into the guide. **Trace this report and decision** follows the selected letter, receipt rule and queue entry. Replay the same consultant letter filed to the current or prior request, then check the structure of a copy of the fixture. A structural pass cannot establish clinical correctness, real-world receipt or full FHIR conformance. [Technical evidence](https://safetymp.github.io/Asclepius/workspace/)
