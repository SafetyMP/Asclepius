# Interface assets

All captures use synthetic examples. **NOT_FOR_CLINICAL_USE.**

## Current interface

| File | Purpose |
| --- | --- |
| [shift-practice.jpg](shift-practice.jpg) | Call desk conversation and clock before the first decision |
| [referral-study.jpg](referral-study.jpg) | Letter comparison and the Willow–Cedar handoff |
| [referral-trace.jpg](referral-trace.jpg) | Selected letter and the queue entry carried into the technical guide |

## Historical journey and desk captures

The [care journey](historical/care-journey.jpg), [referral handoff](historical/referral-handoff.jpg)
and [referral desk](historical/referral-desk.png) show earlier versions of the exercise.
All [historical captures](historical/) use synthetic examples.

## Historical console assets

These files preserve the former clinical-console presentation. They are not
screenshots of the current interface and are no longer displayed as its demo.

| File | Historical content |
| --- | --- |
| [`demo.gif`](historical/demo.gif) | Former overview, patients, interactions, and CDS sequence |
| [`overview.png`](historical/overview.png) | Former dashboard and workflow index |
| [`patients.png`](historical/patients.png) | Former Patient search controls |
| [`interactions.png`](historical/interactions.png) | Former drug-interaction API controls |
| [`cds.png`](historical/cds.png) | Former CDS API controls |
| [`validate.png`](historical/validate.png) | Former validation page |

## Refresh current screenshots

The [`capture-screenshots.mjs`](../../web/scripts/capture-screenshots.mjs) script
captures the shift, selected referral review and its technical filing replay as JPEGs.
It does not regenerate the historical PNGs or GIF.

```bash
# From web/, after installing dependencies
npm run build
npm run start
# In a second terminal, also from web/
npx playwright install chromium
npm run screenshots
```

For a Pages-subpath preview, set `SCREENSHOT_BASE_URL` to the served URL including
`/Asclepius/`. Set `SCREENSHOT_OUTPUT_DIR` to a temporary review directory to
inspect captures before replacing tracked assets. Review the rendered images;
a successful capture alone does not establish visual quality.
