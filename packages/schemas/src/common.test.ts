import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { stellarAddressSchema } from './common.js';

const VALID_ACCOUNT = 'GAAACAQDAQCQMBYIBEFAWDANBYHRAEISCMKBKFQXDAMRUGY4DUPB7JZX';
const VALID_CONTRACT = 'CAQCCIRDEQSSMJZIFEVCWLBNFYXTAMJSGM2DKNRXHA4TUOZ4HU7D7V6Z';
const BAD_CHECKSUM = 'GAAACAQDAQCQMBYIBEFAWDANBYHRAEISCMKBKFQXDAMRUGY4DUPB7JZB';

describe('stellarAddressSchema', () => {
  it('accepts a valid account (G) address', () => {
    assert.equal(stellarAddressSchema.safeParse(VALID_ACCOUNT).success, true);
  });

  it('accepts a valid contract (C) address', () => {
    assert.equal(stellarAddressSchema.safeParse(VALID_CONTRACT).success, true);
  });

  it('rejects a value that is too short', () => {
    assert.equal(stellarAddressSchema.safeParse(VALID_ACCOUNT.slice(0, 55)).success, false);
  });

  it('rejects a wrong prefix', () => {
    assert.equal(stellarAddressSchema.safeParse(`X${VALID_ACCOUNT.slice(1)}`).success, false);
  });

  it('rejects a corrupted checksum', () => {
    assert.equal(stellarAddressSchema.safeParse(BAD_CHECKSUM).success, false);
  });
});
