import assert from 'node:assert/strict';

export const CHECK_STATUS = Object.freeze({ PASS: 'pass', FAIL: 'fail', NOT_VERIFIED: 'not_verified' });
export const ORDER_STATUS = Object.freeze({ CHARGEABLE: 'chargeable', REFUNDED: 'refunded' });
export const NOTIFICATION_TYPE = Object.freeze({ ITEM: 'get_item_test', ORDER: 'order_status_change_test' });
export const ORDER_ID_INCREMENT = 1;
export const INVALID_SIGNATURE_CODE = 10;

const POSITIVE_ID_PATTERN = /^[1-9]\d*$/;
const ID_FIELDS = Object.freeze(['appId', 'userId']);
const ITEM_FIELDS = Object.freeze(['price', 'quantity']);
const ADAPTER_METHODS = Object.freeze(['sendNotification', 'readQuantity']);

export function validateOptions(options) {
  if (!options || typeof options !== 'object') {
    throw new TypeError('The adapter must export a default options object');
  }

  validateIds(options);
  validateOrderId(options.orderId);
  validateItem(options.item);
  validateSecret(options.secret);
  validateAdapters(options);
}

function validateIds(options) {
  for (const field of ID_FIELDS) {
    if (!POSITIVE_ID_PATTERN.test(String(options[field]))) {
      throw new TypeError(`${field} must be a positive ID`);
    }
  }
}

function validateOrderId(orderId) {
  if (!Number.isSafeInteger(orderId) || orderId <= 0 || orderId >= Number.MAX_SAFE_INTEGER) {
    throw new TypeError('orderId must be an unused positive safe integer');
  }
}

function validateItem(item) {
  if (typeof item?.id !== 'string' || item.id.length === 0) {
    throw new TypeError('item.id is required');
  }

  for (const field of ITEM_FIELDS) {
    if (!Number.isSafeInteger(item[field]) || item[field] <= 0) {
      throw new TypeError(`item.${field} must be a positive safe integer`);
    }
  }
}

function validateSecret(secret) {
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new TypeError('secret must contain the test application key');
  }
}

function validateAdapters(options) {
  for (const field of ADAPTER_METHODS) {
    if (typeof options[field] !== 'function') {
      throw new TypeError(`${field} must be a function from your test adapter`);
    }
  }
}

export function assertCallbackReply(reply) {
  assert.ok(
    reply && typeof reply === 'object' && ('response' in reply || 'error' in reply),
    'sendNotification must return the parsed callback JSON, not a fetch Response or invented acknowledgement',
  );
}

function assertCallbackAccepted(reply, notificationType) {
  if (reply.error) {
    const code = reply.error.error_code;
    const hint = code === INVALID_SIGNATURE_CODE
      ? ' Check that adapter.secret and the handler context use the same test key.'
      : '';

    assert.fail(`${notificationType} returned error_code=${code}.${hint}`);
  }
}

export function assertOrderResponse(reply, orderId) {
  if (reply?.error?.critical === false) {
    throw new Error('The callback remains temporarily unavailable after one retry');
  }

  assertCallbackAccepted(reply, NOTIFICATION_TYPE.ORDER);
  assert.equal(reply?.response?.order_id, orderId, 'Expected the documented response.order_id');
}

export function assertCatalogReply(reply, item) {
  assertCallbackAccepted(reply, NOTIFICATION_TYPE.ITEM);
  assert.equal(reply?.response?.price, item.price);
  assert.equal(typeof reply?.response?.title, 'string');
  assert.ok(reply.response.title.length > 0);

  if (reply.response.item_id !== undefined) {
    assert.equal(reply.response.item_id, item.id);
  }
}

export function assertInvalidSignatureReply(reply) {
  assert.equal(reply?.error?.error_code, INVALID_SIGNATURE_CODE);
  assert.equal(reply?.error?.critical, true);
  assert.ok(!reply?.response);
}

export function assertPersistedQuantity(quantity) {
  assert.ok(Number.isSafeInteger(quantity), 'readQuantity must return an integer from the real test store');
}

export function assertExpectedQuantity(actual, expected) {
  assert.equal(actual, expected,
    'Unexpected persisted quantity: inspect the saved grant and ensure both adapter functions use the same store/user/item; do not return a constant');
}

export function classifyError(error) {
  return error instanceof assert.AssertionError ? CHECK_STATUS.FAIL : CHECK_STATUS.NOT_VERIFIED;
}
