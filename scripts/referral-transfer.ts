import { readFileSync, statSync } from 'node:fs';
import { REFERRAL_TRANSFER_VERSION, dispositions, evidenceTypes, owners, referralCases, scoreReferralTransfer } from '../src/domain/referral-training/transfer.ts';

const args = process.argv.slice(2);
try {
  if (args.length === 0) {
    console.log(JSON.stringify({ version: REFERRAL_TRANSFER_VERSION, packets: referralCases, choices: { dispositions, owners, evidenceTypes } }, null, 2));
  } else if (args.length === 2 && args[0] === '--score' && args[1]) {
    const file = args[1];
    const info = statSync(file);
    if (!info.isFile() || info.size > 16_000) throw new Error('Choose a small local exercise response file.');
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).sort().join(',') !== 'responses,version' || !('version' in parsed) || parsed.version !== REFERRAL_TRANSFER_VERSION || !('responses' in parsed)) throw new Error('Exercise version does not match.');
    console.log(JSON.stringify(scoreReferralTransfer(parsed.responses), null, 2));
  } else throw new Error('Run without arguments to export packets, or add --score RESPONSES.json.');
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Invalid exercise JSON.' : error instanceof Error ? error.message : 'Could not read the exercise file.');
  process.exitCode = 2;
}
