import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import {
  REFERRAL_TRANSFER_VERSION,
  dispositions,
  evidenceTypes,
  owners,
  referralCases,
  scoreReferralTransfer,
} from '../src/domain/referral-training/transfer.ts';

const MAX_BYTES = 16_000;
const smallFileRequired = 'Choose a small local exercise response file.';

function readResponse(file: string): string {
  // Check and read the same open file; never reopen a path we have already checked.
  const fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.size > MAX_BYTES) throw new Error(smallFileRequired);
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
  if (args.length === 0) {
    console.log(JSON.stringify({
      version: REFERRAL_TRANSFER_VERSION,
      packets: referralCases,
      choices: { dispositions, owners, evidenceTypes },
    }, null, 2));
  } else if (args.length === 2 && args[0] === '--score' && args[1]) {
    const parsed: unknown = JSON.parse(readResponse(args[1]));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
        Object.keys(parsed).sort().join(',') !== 'responses,version' ||
        !('version' in parsed) || parsed.version !== REFERRAL_TRANSFER_VERSION || !('responses' in parsed)) {
      throw new Error('Exercise version does not match.');
    }
    console.log(JSON.stringify(scoreReferralTransfer(parsed.responses), null, 2));
  } else {
    throw new Error('Run without arguments to export packets, or add --score RESPONSES.json.');
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Invalid exercise JSON.' : error instanceof Error ? error.message : 'Could not read the exercise file.');
  process.exitCode = 2;
}
