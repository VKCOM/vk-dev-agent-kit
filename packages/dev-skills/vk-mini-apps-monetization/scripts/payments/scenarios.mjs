import assert from 'node:assert/strict';
import {
  createChargeNotification,
  createInvalidNotification,
  createItemNotification,
  createRefundNotification,
} from './notifications.mjs';
import { ORDER_ID_INCREMENT, assertCatalogReply, assertInvalidSignatureReply } from './utils.mjs';

export class PurchaseScenarios {
  _options;
  _initialQuantity;
  _callbacks;
  _firstOrderId;
  _concurrentOrderId;
  _itemNotification;
  _invalidNotification;
  _firstCharge = null;
  _concurrentCharge = null;
  _firstReply = null;
  _firstRefund = null;

  constructor(options, initialQuantity, callbacks) {
    this._options = options;
    this._initialQuantity = initialQuantity;
    this._callbacks = callbacks;
    this._firstOrderId = options.orderId;
    this._concurrentOrderId = this._firstOrderId + ORDER_ID_INCREMENT;
    this._itemNotification = createItemNotification(options);
    this._invalidNotification = createInvalidNotification(this._itemNotification);
  }

  getChecks() {
    return [
      this._createCheck('Invalid signature is rejected without changing inventory', 0, this._rejectInvalidSignature),
      this._createCheck('The real catalog returns the expected item and price', 0, this._readCatalog),
      this._createCheck('A confirmed order grants the item once', 1, this._chargeFirst),
      this._createCheck('An identical retry does not grant again', 1, this._retryFirst),
      this._createCheck('Concurrent first deliveries of a new order grant once', 2, this._chargeConcurrent),
      this._createCheck('A refund removes the first order grant', 1, this._refundFirst),
      this._createCheck('An identical refund retry does not remove the item twice', 1, this._refundFirst),
      this._createCheck('Refunding the concurrent order restores the initial quantity', 0, this._refundConcurrent),
    ];
  }

  _createCheck(name, grants, execute) {
    const expectedQuantity = grants === 0
      ? this._initialQuantity
      : this._initialQuantity + this._options.item.quantity * grants;

    return { name, expectedQuantity, execute: execute.bind(this) };
  }

  async _rejectInvalidSignature() {
    const reply = await this._callbacks.sendNotification(this._invalidNotification);

    assertInvalidSignatureReply(reply);

    return reply;
  }

  async _readCatalog() {
    const reply = await this._callbacks.sendNotification(this._itemNotification);

    assertCatalogReply(reply, this._options.item);
    this._prepareOrders(reply.response);

    return reply;
  }

  _prepareOrders(catalogItem) {
    this._firstCharge = createChargeNotification(this._options, catalogItem, this._firstOrderId);
    this._concurrentCharge = createChargeNotification(this._options, catalogItem, this._concurrentOrderId);
    this._firstRefund = createRefundNotification(this._firstCharge, this._options.secret);
  }

  async _chargeFirst() {
    this._firstReply = await this._callbacks.sendOrderNotification(this._firstCharge);

    return this._firstReply;
  }

  async _retryFirst() {
    const reply = await this._callbacks.sendOrderNotification(this._firstCharge);

    assert.equal(reply.response.app_order_id, this._firstReply.response.app_order_id);

    return reply;
  }

  async _chargeConcurrent() {
    const notification = this._concurrentCharge;
    const initialReplies = await Promise.all([
      this._callbacks.sendNotification(notification),
      this._callbacks.sendNotification(notification),
    ]);

    const replies = await Promise.all(
      initialReplies.map((reply) => this._callbacks.settleOrderReply(notification, reply)),
    );

    assert.equal(replies[0].response.app_order_id, replies[1].response.app_order_id);

    return replies;
  }

  _refundFirst() {
    return this._callbacks.sendOrderNotification(this._firstRefund);
  }

  async _refundConcurrent() {
    const notification = createRefundNotification(this._concurrentCharge, this._options.secret);

    return this._callbacks.sendOrderNotification(notification);
  }
}
