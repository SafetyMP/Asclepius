# Asclepius · Referral desk training

[**Work a fictional shift**](https://safetymp.github.io/Asclepius/) · [Trainer’s guide](docs/training/JOURNEYS.md) · [Documentation](docs/README.md)

Willow Clinic gives every new coordinator 20 minutes with a mentor. Could
a one-page guide or an interactive shift free up coaching time? A shorter
call list looks good until someone discovers an unanswered referral dropped
from it. [SafetyMP’s case for checking which calls the next shift can skip](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/asclepius.md)
explains why the training lead should count early closures and repeat calls
separately.

Work three messages as Willow Clinic’s coordinator. See when to keep chasing
a reply from Cedar’s specialists and when to pass the letter to Maya’s clinician.

Then try Nora’s two letters without hints. Compare your first decisions with
a retry. As the supervisor, choose a walkthrough, a one-page guide or a small
interactive pilot. Adjust learner time, mentor time and setup effort to see
what would justify a trial. Everything stays in the browser.

> **NOT_FOR_CLINICAL_USE — NOT FOR CLINICAL USE.** Fictional exercises only.
> No referral is sent. A filed letter does not establish that care occurred.
> No measured effects on staff time, training outcomes or patient care are claimed.

![Willow’s original request and Cedar’s first reply on the shift timeline](docs/assets/shift-practice.jpg)

Open **Technical · Test the filing rule** to change the document or request
without disturbing your decisions. **Replay shift** clears the attempt.
[Separate training and developer tools](docs/README.md) cover more practice
cases, staff time estimates, group comparisons and the technical trace.

## Run the browser demo locally

Use Node 22, npm 10.9.2 and Python 3. SQLite may need a C++ toolchain.

```sh
npm ci
npm ci --prefix web
npm run build --prefix web
npm run start --prefix web
```

Open [the local preview](http://127.0.0.1:3200).
Run `npm run gate` and `npm run docs:check` for core and links.
The [web guide](web/README.md) covers browser checks and Pages deployment.

## Scope and community

The separate [local FHIR teaching API](docs/development/teaching-api.md)
covers a limited R4 subset. The drug interaction knowledge base is intentionally
incomplete. Never use it to judge safety. Asclepius is neither a certified medical
device nor HIPAA- or HITRUST-compliant. Never enter real patient data.

[Contribute](.github/CONTRIBUTING.md) · [Get help](.github/SUPPORT.md) ·
[Report a vulnerability privately](.github/SECURITY.md) ·
[Apache 2.0 license](LICENSE) · [Notice](NOTICE.md)
