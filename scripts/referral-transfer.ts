import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import {
  compareReferralGroups,
  comparisonExample,
  dispositions,
  evidenceTypes,
  owners,
  REFERRAL_TRANSFER_VERSION,
  referralCases,
  scoreReferralFile,
} from '../src/domain/referral-training/transfer.ts';

const MAX_BYTES = 16_000;
const smallFileRequired = 'Choose a small local exercise response file.';

const seen = new Set<string>();
function readResponse(file: string): string {
  // Check and read the same open file; never reopen a path we have already checked.
  const fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.size > MAX_BYTES) throw new Error(smallFileRequired);
    const key = info.dev + '/' + info.ino;
    if (seen.has(key)) throw new Error('Use each attempt file only once.');
    seen.add(key);
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let used = 0;
    while (used <= MAX_BYTES) {
      const count = readSync(fd, buffer, used, buffer.length - used, null);
      if (count === 0) return buffer.toString('utf8', 0, used);
      used += count;
    }
    throw new Error(smallFileRequired);
  } finally {
    closeSync(fd);
  }
}

const args = process.argv.slice(2);
try {
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    console.log(`Asclepius · Referral practice · NOT_FOR_CLINICAL_USE
Synthetic practice only. Local scoring, no API connection or uploads.

npm run referral                         List seven packets and allowed choices as JSON
npm run referral -- --example same       Equal totals, different filing errors
npm run referral -- --example missing    No shared report opportunity
npm run referral -- --example unequal    Compare different group sizes
npm run referral -- --score FILE         Score one versioned response file
npm run referral -- --compare FILE... --against FILE...

Use --silent with npm for machine-readable output, e.g. npm run --silent referral -- --example same
Each group takes 1–50 distinct local files, up to ${MAX_BYTES} bytes per file.
Version ${REFERRAL_TRANSFER_VERSION}. Use only fictional choices.
Examples use constructed attempts. A missing opportunity has no error rate.
See docs/training/REFERRAL_TRANSFER.md for the response format and limits.`);
  } else if (args.length === 2 && args[0] === '--example') {
    const mode = args[1];
    if (mode !== 'same' && mode !== 'missing' && mode !== 'unequal') {
      throw new Error('Choose same, missing or unequal. Run --help for examples.');
    }
    const { guide, walkthrough } = comparisonExample(mode);
    console.log(JSON.stringify(compareReferralGroups(guide, walkthrough), null, 2));
  } else if (args.length === 0) {
    console.log(
      JSON.stringify(
        {
          version: REFERRAL_TRANSFER_VERSION,
          packets: referralCases,
          choices: { dispositions, owners, evidenceTypes },
        },
        null,
        2,
      ),
    );
  } else if (args.length === 2 && args[0] === '--score' && args[1]) {
    console.log(JSON.stringify(scoreReferralFile(JSON.parse(readResponse(args[1]))), null, 2));
  } else if (args[0] === '--compare' && args.includes('--against')) {
    const split = args.indexOf('--against');
    const readGroup = (files: string[]): unknown[] => {
      if (!files.length || files.length > 50 || files.some((file) => file.startsWith('--'))) {
        throw new Error('Use 1 to 50 choices files per group.');
      }
      return files.map((file) => JSON.parse(readResponse(file)));
    };
    const comparison = compareReferralGroups(
      readGroup(args.slice(1, split)),
      readGroup(args.slice(split + 1)),
    );
    console.log(JSON.stringify(comparison, null, 2));
  } else {
    throw new Error(
      'Run --help for listing, --example, --score and --compare usage.',
    );
  }
} catch (error) {
  const message =
    error instanceof SyntaxError
      ? 'Invalid exercise JSON.'
      : error instanceof Error && !('code' in error)
        ? error.message
        : smallFileRequired;
  console.error(message);
  process.exitCode = 2;
}
