# 0015. Bind explicit patient operations to the verified patient ID

The local teaching API uses the [Lean patient decision](../../formal/PatientAccess.lean) for individual Patient requests, CDS Hooks evaluation and medication interaction checks. A verified principal with a patient-context scope and a patient ID may use those operations only for that same, well-formed FHIR ID. A mixed set of patient and other scopes retains the binding. A principal without both a patient scope and a patient ID continues through the existing scope and route checks.

The Lean proof covers this identity decision for arbitrary identifier strings given an ID-validity predicate. The TypeScript adapter uses the domain's FHIR ID schema, exact string comparison and the generated decision table. The medication endpoint checks the requested patient before searching for medications. The [route tests](../../tests/integration/http-patient-binding.test.ts) exercise signed synthetic tokens against all three paths.

Run `./scripts/check-patient-access.sh` with Elan installed to check the proof and compare the generated table with the API's copy. Run `npm run gate` for the API tests. Coverage is limited to the named operations. Collection searches, other resource types and general SMART compartment isolation require separate work. The static referral exercise uses its own filing rule.
