# Asclepius documentation

[Repository setup](../README.md) · [Source map](development/source-map.md) · [Architecture decisions](adr/README.md)

**NOT_FOR_CLINICAL_USE.** Use synthetic data only. The local teaching API and
static browser app run independently.

## Development

| Task | Start here |
| --- | --- |
| Parse a request and its coordination task, run the server, or trace a validation error | [FHIR teaching API](development/teaching-api.md) |
| Locate the library, services, adapters and test suites | [Source map](development/source-map.md) |
| Work through access, creation, updates, history and deletion | [In-memory patient API](https://safetymp.github.io/Asclepius/#lifecycle) · [Twelve-area code explorer](https://safetymp.github.io/Asclepius/#implementation) |
| Develop, test or deploy the static app | [Web package](../web/README.md) |
| Follow a browser filing choice into the generated table | [Filing rule and regeneration](adr/0014-referral-filing-rule.md) · [Interactive evidence inspector](https://safetymp.github.io/Asclepius/workspace/) |
| Inspect the local authorization and audit contracts | [Patient operations](adr/0015-patient-operation-authorization.md) · [Audit chain](adr/0009-hash-chained-audit.md) |

## Separate training tools

The [training index](training/README.md) groups the shift, independent exercises,
and supervisor comparison. Use the [trainer’s guide](training/JOURNEYS.md) for
the worked cases or the [scoring rubric](training/REFERRAL_TRANSFER.md) for a new group.

## Maintenance and history

- [Scope and limits](project/PROJECT.md) · [Discovery checks](project/DISCOVERABILITY.md) · [Screenshot inventory](assets/README.md)
- [Contributor guide](../.github/CONTRIBUTING.md) · [Conduct](../.github/CODE_OF_CONDUCT.md) · [Agent guidance](../AGENTS.md)
- [Support](../.github/SUPPORT.md) · [Private security reporting](../.github/SECURITY.md)
- [Apache 2.0 license](../LICENSE) · [Attribution notice](legal/NOTICE.md)
- [Design history](archive/DESIGN-PIVOT.md) · [Archived harness records](archive/harness/README.md)
