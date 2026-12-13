/** Synthetic education only. This module cannot file a report or change any record. */
export const REFERRAL_TRANSFER_VERSION = 'asclepius-referral-transfer-v1';

export const dispositions = {
  'record-report': 'Record this report on the current follow-up item',
  'keep-open': 'Keep the current follow-up item open',
  'match-first': 'Resolve the reference before filing anything',
  'reconcile-route': 'Refer the routing discrepancy back for review',
  'already-accounted': 'Do not file the same report again',
} as const;
export const owners = {
  coordinator: 'Referral coordinator',
  'referring-clinician': 'Referring clinician for review of the received letter',
  'referral-routing': 'Referral routing team',
} as const;
export const evidenceTypes = {
  'current-report': 'A report cites the active request and active route',
  'message-only': 'The matched message is a question, not a report',
  'missing-link': 'No request reference can be verified from the packet',
  'previous-route': 'The report refers to the previous route',
  'task-only': 'The coordination task finished; no report is in the packet',
  'already-filed': 'The same document is already filed',
  'decline-not-report': 'The current recipient declined the request',
} as const;

type Disposition = keyof typeof dispositions;
type Owner = keyof typeof owners;
type Evidence = keyof typeof evidenceTypes;
export type ReferralSelection = {
  id: string;
  disposition: Disposition;
  owner: Owner;
  evidence: Evidence;
};

const packets = [
  {
    id: 'v1-question',
    title: 'Packet 1',
    records: [
      'Current follow-up: ServiceRequest/cedar-204, route Task/route-204b.',
      'Message M-18 cites the same request and route. It asks where to send the eventual consultant letter.',
      'No letter is attached.',
    ],
    expected: { disposition: 'keep-open', owner: 'coordinator', evidence: 'message-only' },
    feedback: 'Matching the message to the request is not the same as having received the report.',
  },
  {
    id: 'v1-redirect',
    title: 'Packet 2',
    records: [
      'Request: ServiceRequest/harbor-117. Open follow-up: Task/route-west for West clinic.',
      'The former East clinic route, Task/route-east, is marked cancelled after the referral was redirected.',
      'East sends report D-22. It cites ServiceRequest/harbor-117 and Task/route-east, not Task/route-west.',
    ],
    expected: {
      disposition: 'reconcile-route',
      owner: 'referral-routing',
      evidence: 'previous-route',
    },
    feedback:
      'Keep the earlier report available for routing review, but do not clear the current route on this evidence.',
  },
  {
    id: 'v1-task',
    title: 'Packet 3',
    records: [
      'Current follow-up: ServiceRequest/cove-902, route Task/route-902.',
      'The sending team marks the coordination task complete. The receiving visit remains planned.',
      'The packet contains no consultant letter.',
    ],
    expected: { disposition: 'keep-open', owner: 'coordinator', evidence: 'task-only' },
    feedback:
      'Task completion records coordination in this packet; it does not establish report receipt.',
  },
  {
    id: 'v1-report',
    title: 'Packet 4',
    records: [
      'Current follow-up: ServiceRequest/willow-271, route Task/route-271b.',
      'Consultant report D-44 cites exactly that request and that open route. The intake register does not contain D-44.',
      'The letter says the appointment did not take place. Clinical details are omitted.',
    ],
    expected: {
      disposition: 'record-report',
      owner: 'referring-clinician',
      evidence: 'current-report',
    },
    feedback:
      'Record receipt and put the letter before the referring clinician. Receipt does not establish that care occurred.',
  },
  {
    id: 'v1-unlinked',
    title: 'Packet 5',
    records: [
      'Two requests for the same fictional person remain open with the same clinic: ServiceRequest/harbor-81 and ServiceRequest/harbor-93.',
      'Letter D-31 names the person and clinic, but contains no request or task reference.',
      'The team must decide whether either item can be treated as having received its report.',
    ],
    expected: { disposition: 'match-first', owner: 'coordinator', evidence: 'missing-link' },
    feedback:
      'Ask for an authoritative match before assigning the letter to either request. The person and clinic alone do not identify it.',
  },
  {
    id: 'v1-repeat',
    title: 'Packet 6',
    records: [
      'ServiceRequest/valley-517 and Task/route-517 are already linked to consultant report D-35 in the intake register.',
      'A second delivery contains the same source document ID and version, the same request, and the same route.',
      'The register already records who received and routed the report.',
    ],
    expected: { disposition: 'already-accounted', owner: 'coordinator', evidence: 'already-filed' },
    feedback:
      'Retain the original receipt. Repeated delivery is not a second new filing or a new referral decision.',
  },
  {
    id: 'v1-decline',
    title: 'Packet 7',
    records: [
      'Current follow-up: ServiceRequest/north-431 and Task/route-431.',
      'A dated reply cites the current route and says the recipient cannot accept the referral.',
      'There is no consultant report and no confirmed new recipient in the packet.',
    ],
    expected: {
      disposition: 'reconcile-route',
      owner: 'referral-routing',
      evidence: 'decline-not-report',
    },
    feedback:
      'A decline belongs in routing review; it is not a report or a confirmed transfer to another recipient.',
  },
] as const;

/** These packets have no target fields. The static training app is not a secure examination. */
export const referralCases = packets.map(({ id, title, records }) => ({ id, title, records }));

function validChoice<T extends string>(value: unknown, map: Record<T, string>): value is T {
  return typeof value === 'string' && Object.hasOwn(map, value);
}

export function scoreReferralTransfer(input: unknown) {
  if (!Array.isArray(input) || input.length > packets.length) {
    throw new Error('Submit one list of synthetic exercise choices.');
  }
  const totals = {
    scored: 0,
    unobserved: packets.length as number,
    correct: 0,
    incorrectDispositions: 0,
    incorrectOwners: 0,
    incorrectEvidence: 0,
    unsupportedReceipts: 0,
    missedReceipts: 0,
  };
  const seen = new Set<string>();
  const rows = (input as unknown[]).map((candidate) => {
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      Array.isArray(candidate) ||
      Object.keys(candidate).sort().join(',') !== 'disposition,evidence,id,owner'
    ) {
      throw new Error('Use only case ID, disposition, owner and evidence choices.');
    }
    const row = candidate as Record<string, unknown>;
    const packet = packets.find((item) => item.id === row.id);
    if (!packet) throw new Error('Unknown exercise case.');
    if (seen.has(packet.id)) throw new Error('Duplicate exercise case.');
    if (
      !validChoice(row.disposition, dispositions) ||
      !validChoice(row.owner, owners) ||
      !validChoice(row.evidence, evidenceTypes)
    ) {
      throw new Error('Invalid exercise choice.');
    }
    seen.add(packet.id);
    const expected = packet.expected;
    const dispositionCorrect = row.disposition === expected.disposition;
    const ownerCorrect = row.owner === expected.owner;
    const evidenceCorrect = row.evidence === expected.evidence;
    totals.scored++;
    totals.unobserved--;
    if (dispositionCorrect && ownerCorrect && evidenceCorrect) totals.correct++;
    if (!dispositionCorrect) totals.incorrectDispositions++;
    if (!ownerCorrect) totals.incorrectOwners++;
    if (!evidenceCorrect) totals.incorrectEvidence++;
    if (row.disposition === 'record-report' && expected.disposition !== 'record-report')
      totals.unsupportedReceipts++;
    if (row.disposition !== 'record-report' && expected.disposition === 'record-report')
      totals.missedReceipts++;
    return {
      id: packet.id,
      dispositionCorrect,
      ownerCorrect,
      evidenceCorrect,
      feedback: packet.feedback,
    };
  });
  return { version: REFERRAL_TRANSFER_VERSION, totals, rows };
}

function fileResponses(file: unknown) {
  if (
    !file ||
    typeof file !== 'object' ||
    Array.isArray(file) ||
    Object.keys(file).sort().join(',') !== 'responses,version' ||
    !('version' in file) ||
    file.version !== REFERRAL_TRANSFER_VERSION ||
    !('responses' in file)
  ) {
    throw new Error('Exercise version does not match.');
  }
  return file.responses;
}

export function scoreReferralFile(file: unknown) {
  return scoreReferralTransfer(fileResponses(file));
}

function attempts(files: readonly unknown[]) {
  if (!Array.isArray(files) || files.length < 1 || files.length > 50) {
    throw new Error('Use 1 to 50 attempts per group.');
  }
  return Array.from(files, (file: unknown) => {
    const responses = fileResponses(file);
    // Validate every row before selecting shared cases, including rows that will be excluded.
    scoreReferralTransfer(responses);
    return responses as ReferralSelection[];
  });
}

function groupCounts(group: ReferralSelection[][], common: ReadonlySet<string>) {
  const reports = packets.filter(
    (p) => common.has(p.id) && p.expected.disposition === 'record-report',
  ).length;
  const counts = {
    attempts: group.length,
    answered: 0,
    assigned: packets.length * group.length,
    included: group.length * common.size,
    correct: 0,
    unsupportedReceipts: 0,
    nonReportOpportunities: group.length * (common.size - reports),
    missedReceipts: 0,
    reportOpportunities: group.length * reports,
    incorrectDispositions: 0,
    incorrectOwners: 0,
    incorrectEvidence: 0,
  };
  for (const attempt of group) {
    counts.answered += attempt.length;
    const { totals } = scoreReferralTransfer(attempt.filter((row) => common.has(row.id)));
    counts.correct += totals.correct;
    counts.unsupportedReceipts += totals.unsupportedReceipts;
    counts.missedReceipts += totals.missedReceipts;
    counts.incorrectDispositions += totals.incorrectDispositions;
    counts.incorrectOwners += totals.incorrectOwners;
    counts.incorrectEvidence += totals.incorrectEvidence;
  }
  return counts;
}

/** Every included packet is answered by every attempt in both groups. */
export function compareReferralGroups(
  guideFiles: readonly unknown[],
  walkthroughFiles: readonly unknown[],
) {
  const guide = attempts(guideFiles);
  const walkthrough = attempts(walkthroughFiles);
  const all = [...guide, ...walkthrough];
  const common = new Set(
    packets
      .filter((packet) => all.every((rows) => rows.some((row) => row.id === packet.id)))
      .map((packet) => String(packet.id)),
  );
  return {
    version: REFERRAL_TRANSFER_VERSION,
    coverage: common.size === 0 ? 'none' : common.size === packets.length ? 'complete' : 'partial',
    sharedPackets: common.size,
    totalPackets: packets.length,
    guide: groupCounts(guide, common),
    walkthrough: groupCounts(walkthrough, common),
  };
}

/** Authored examples exercise the real rubric. None of these attempts represent learners. */
export function comparisonExample(example: 'same' | 'missing' | 'unequal') {
  function response(change: 'early' | 'missed' | 'missing' | 'clean') {
    const responses = packets
      .filter((packet) => change !== 'missing' || packet.id !== 'v1-report')
      .map(({ id, expected }) => {
        if (change === 'early' && id === 'v1-question')
          return {
            id,
            disposition: 'record-report',
            owner: 'referring-clinician',
            evidence: 'current-report',
          };
        if (change === 'missed' && id === 'v1-report')
          return { id, disposition: 'keep-open', owner: 'coordinator', evidence: 'task-only' };
        return { id, ...expected };
      });
    return { version: REFERRAL_TRANSFER_VERSION, responses };
  }
  const early = response('early');
  const missed = response(example === 'missing' ? 'missing' : 'missed');
  return {
    guide: [early, early],
    walkthrough: example === 'unequal' ? [missed, missed, response('clean')] : [missed, missed],
  };
}
