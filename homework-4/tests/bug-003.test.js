import test from 'node:test';
import assert from 'node:assert/strict';
import { isAuthorized } from '../src/auth.js';

// Bug 003: API key was hardcoded in src/auth.js and compared with ===.
// The fix reads ORDERS_API_KEY at call time and compares SHA-256 digests with timingSafeEqual.
// Each test sets its own environment value and restores the old value when it ends.

const ENV_NAME = 'ORDERS_API_KEY';

function withEnv(value, fn) {
  const hadOld = Object.prototype.hasOwnProperty.call(process.env, ENV_NAME);
  const oldValue = process.env[ENV_NAME];
  try {
    if (value === undefined) {
      delete process.env[ENV_NAME];
    } else {
      process.env[ENV_NAME] = value;
    }
    return fn();
  } finally {
    if (hadOld) {
      process.env[ENV_NAME] = oldValue;
    } else {
      delete process.env[ENV_NAME];
    }
  }
}

test('bug 003: returns true when the provided key equals ORDERS_API_KEY', () => {
  withEnv('test-key', () => {
    assert.equal(isAuthorized('test-key'), true);
  });
});

test('bug 003: returns false when the provided key differs from ORDERS_API_KEY', () => {
  withEnv('test-key', () => {
    assert.equal(isAuthorized('wrong-key'), false);
  });
});

test('bug 003: returns false for a key that is a prefix of ORDERS_API_KEY', () => {
  withEnv('test-key', () => {
    assert.equal(isAuthorized('test'), false);
  });
});

test('bug 003: returns false for a key that extends ORDERS_API_KEY', () => {
  withEnv('test-key', () => {
    assert.equal(isAuthorized('test-key-extra'), false);
  });
});

test('bug 003: fails closed when ORDERS_API_KEY is not set', () => {
  withEnv(undefined, () => {
    assert.equal(isAuthorized('test-key'), false);
  });
});

test('bug 003: fails closed when ORDERS_API_KEY is an empty string', () => {
  withEnv('', () => {
    assert.equal(isAuthorized(''), false);
    assert.equal(isAuthorized('test-key'), false);
  });
});

test('bug 003: an empty provided key does not match a configured key', () => {
  withEnv('test-key', () => {
    assert.equal(isAuthorized(''), false);
  });
});

test('bug 003: returns false for a non-string provided key', () => {
  withEnv('test-key', () => {
    assert.equal(isAuthorized(undefined), false);
    assert.equal(isAuthorized(null), false);
    assert.equal(isAuthorized(12345), false);
    assert.equal(isAuthorized(['test-key']), false);
  });
});

test('bug 003: the removed hardcoded key is rejected', () => {
  withEnv('test-key', () => {
    assert.equal(isAuthorized('sk-orders-7f3a91c2d4e8'), false);
  });
});

test('bug 003: the key is read at call time, not at module load', () => {
  withEnv('first-key', () => {
    assert.equal(isAuthorized('first-key'), true);
  });
  withEnv('second-key', () => {
    assert.equal(isAuthorized('first-key'), false);
    assert.equal(isAuthorized('second-key'), true);
  });
});
