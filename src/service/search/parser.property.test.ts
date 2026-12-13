import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { BadRequestError } from '@/errors';
import { parseSearchQuery } from './parser';

describe('synthetic search query properties', () => {
  it('preserves repeated parameters and OR groups across form encoding', () => {
    const value = fc.oneof(
      fc.string({ unit: 'binary', maxLength: 24 }),
      fc.string({ unit: fc.constantFrom(',', '&', '=', '%', '+', ' ', '文'), maxLength: 24 }),
    );
    const group = fc.array(value, { minLength: 1, maxLength: 5 });
    fc.assert(
      fc.property(fc.array(group, { minLength: 1, maxLength: 5 }), (groups) => {
        const encode = (text: string) => new URLSearchParams([['', text]]).toString().slice(1);
        const query = groups.map((values) => `name=${values.map(encode).join(',')}`).join('&');
        const parsed = parseSearchQuery('Patient', query);
        expect(parsed.params).toEqual(groups.map((values) => ({ name: 'name', values })));
        expect(parsed.result).toEqual({});
      }),
      { seed: 20261213, numRuns: 300 },
    );
  });

  it('validates every repeated pagination value before using the final one', () => {
    const max = BigInt(Number.MAX_SAFE_INTEGER);
    const integer = fc.oneof(
      fc.bigInt({ min: 0n, max }),
      fc.bigInt({ min: -max, max: 2n * max }),
      fc.constantFrom(0n, 1n, max, max + 1n),
    );
    fc.assert(
      fc.property(
        fc.constantFrom('count', 'page'),
        fc.array(integer, { minLength: 1, maxLength: 5 }),
        (field, values) => {
          const min = field === 'count' ? 0n : 1n;
          const query = values.map((n, i) => `${i % 2 ? '%5F' : '_'}${field}=${n}`).join('&');
          const parse = () => parseSearchQuery('Patient', query);
          if (values.some((n) => n < min || n > max)) {
            expect(parse).toThrow(BadRequestError);
          } else {
            expect(parse().result).toEqual({ [field]: Number(values.at(-1)) });
          }
        },
      ),
      { seed: 20261214, numRuns: 300 },
    );
  });

  it('round-trips form-encoded values without turning data into query structure', () => {
    const atoms = ['', ',', '%2C', '+', ' ', '&', '=', '?', '#', 'Δ', '📎'];
    for (const left of atoms) {
      for (const right of atoms) {
        const value = left + right;
        const query = new URLSearchParams({ name: value }).toString();
        const parsed = parseSearchQuery('Patient', `?${query},other&name=x`);
        expect(parsed.params, query).toEqual([
          { name: 'name', values: [value, 'other'] },
          { name: 'name', values: ['x'] },
        ]);
        expect(parsed.result).toEqual({});
      }
    }
  });

  it('agrees with exact integer arithmetic around both pagination limits', () => {
    const max = BigInt(Number.MAX_SAFE_INTEGER);
    for (const field of ['page', 'count'] as const) {
      const min = field === 'page' ? 1n : 0n;
      for (const boundary of [min, max]) {
        for (let offset = -16n; offset <= 16n; offset++) {
          const n = boundary + offset;
          const query = `_${field}=${n}`;
          const parse = () => parseSearchQuery('Patient', query);
          if (n < min || n > max) {
            expect(parse, query).toThrow(BadRequestError);
          } else {
            expect(parse().result[field], query).toBe(Number(n));
          }
        }
      }
    }
  });

  it('rejects truncated UTF-8 escapes in keys, values and result operators', () => {
    for (const symbol of ['é', '文', '📎']) {
      const encoded = encodeURIComponent(symbol);
      for (let end = 1; end < encoded.length; end++) {
        const partial = encoded.slice(0, end);
        for (const prefix of ['synthetic', 'name=synthetic', '_sort=synthetic']) {
          const parse = () => parseSearchQuery('Patient', prefix + partial);
          expect(parse).toThrow(BadRequestError);
          expect(parse).not.toThrow(/synthetic/);
        }
      }
    }
  });
});
