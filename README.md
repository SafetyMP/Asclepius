# Asclepius · Referral desk training

[**Work a fictional shift**](https://safetymp.github.io/Asclepius/) · [Trainer’s guide](docs/training/JOURNEYS.md) · [Documentation](docs/README.md)

A referral coordinator receives three messages from the same clinic. Filing too
early can hide an unanswered request. Waiting too long leaves the next shift
chasing a report that already arrived.

Make each decision and print a coaching note. It compares your choices with
two habits that can produce very different errors. A team lead can see which
judgment to rehearse and test it again on seven separate cases. No account,
server setup or patient data required.

> **NOT_FOR_CLINICAL_USE — NOT FOR CLINICAL USE.** Fictional exercises only.
> No referral is sent. A filed letter does not establish that care occurred.
> No measured effects on staff time, training outcomes or patient care are claimed.

![Willow’s original request and Cedar’s first reply on the shift timeline](docs/assets/shift-practice.jpg)

| I want to… | Start here |
| --- | --- |
| Coach a specific error | [Compare two letters for Maya](https://safetymp.github.io/Asclepius/referral-review/) or [practice on new packets](https://safetymp.github.io/Asclepius/referral-training/) |
| Evaluate an onboarding pilot | [Compare groups with the same score](https://safetymp.github.io/Asclepius/referral-training/compare/) and [model staff time](https://safetymp.github.io/Asclepius/referral-review/#pilot-title) |
| Check how receipt is determined | [Technical trace](https://safetymp.github.io/Asclepius/workspace/) and [filing rule](web/formal/Filing.lean) |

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
