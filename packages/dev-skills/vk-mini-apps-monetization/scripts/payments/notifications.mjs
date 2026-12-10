import { createHash } from 'node:crypto';
import { NOTIFICATION_TYPE, ORDER_STATUS } from './utils.mjs';

const SIGNATURE_ALGORITHM = 'md5';
const SIGNATURE_ENCODING = 'hex';
const TEXT_ENCODING = 'utf8';
const SCALAR_TYPES = Object.freeze(['string', 'number', 'boolean', 'bigint']);
const INVALID_SIGNATURE_DIGITS = Object.freeze(['0', '1']);
const API_VERSION = '5.132';
const LANGUAGE = 'ru_RU';
const MILLISECONDS_PER_SECOND = 1_000;

export function signVkNotification(parameters, secret) {
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new TypeError('A test application key is required');
  }

  const signedParameters = normalizeParameters(parameters);

  signedParameters.sig = calculateSignature(signedParameters, secret);

  return signedParameters;
}

function normalizeParameters(parameters) {
  const normalized = {};

  for (const [name, value] of Object.entries(parameters)) {
    if (name === 'sig') {
      continue;
    }

    validateScalar(name, value);
    normalized[name] = String(value);
  }

  return normalized;
}

function validateScalar(name, value) {
  if (!SCALAR_TYPES.includes(typeof value)) {
    throw new TypeError(`Notification field ${name} must be a decoded scalar`);
  }
}

function calculateSignature(parameters, secret) {
  const signatureSource = Object.keys(parameters)
    .sort()
    .map((name) => `${name}=${parameters[name]}`)
    .join('');

  return createHash(SIGNATURE_ALGORITHM)
    .update(signatureSource + secret, TEXT_ENCODING)
    .digest(SIGNATURE_ENCODING);
}

function commonParameters(options, orderId) {
  return {
    app_id: options.appId,
    user_id: options.userId,
    receiver_id: options.userId,
    order_id: orderId,
    item: options.item.id,
  };
}

export function createItemNotification(options) {
  const parameters = {
    ...commonParameters(options, options.orderId),
    lang: LANGUAGE,
    version: API_VERSION,
    notification_type: NOTIFICATION_TYPE.ITEM,
  };

  return signVkNotification(parameters, options.secret);
}

export function createInvalidNotification(notification) {
  const [replacement, fallback] = INVALID_SIGNATURE_DIGITS;
  const firstCharacter = notification.sig.startsWith(replacement) ? fallback : replacement;

  return { ...notification, sig: firstCharacter + notification.sig.slice(1) };
}

export function createChargeNotification(options, catalogItem, orderId) {
  const parameters = {
    ...commonParameters(options, orderId),
    ...orderItem(catalogItem, orderId),
    date: Math.floor(Date.now() / MILLISECONDS_PER_SECOND),
    version: API_VERSION,
    notification_type: NOTIFICATION_TYPE.ORDER,
    status: ORDER_STATUS.CHARGEABLE,
  };

  return signVkNotification(parameters, options.secret);
}

function orderItem(catalogItem, orderId) {
  return {
    item_id: `local-test-item-${orderId}`,
    item_price: catalogItem.price,
    item_discount: catalogItem.discount ?? 0,
    item_title: catalogItem.title,
    item_photo_url: catalogItem.photo_url ?? '',
  };
}

export function createRefundNotification(charge, secret) {
  return signVkNotification({ ...charge, status: ORDER_STATUS.REFUNDED }, secret);
}
