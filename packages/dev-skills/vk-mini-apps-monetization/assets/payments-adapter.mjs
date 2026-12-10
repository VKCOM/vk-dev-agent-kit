import { handlePayment } from '../server/payments.mjs';
import { createStore } from '../server/store.mjs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const secret = process.env.VK_PAYMENT_TEST_SECRET;

if (!secret) {
  throw new Error('Set VK_PAYMENT_TEST_SECRET to the key used by the test handler');
}

const appId = '123';
const userId = '456';

const directory = await mkdtemp(join(tmpdir(), 'vk-payment-adapter-'));
const store = await createStore(join(directory, 'state.json'));
const context = { store, secret, appId, userId };

export default {
  appId,
  userId,
  secret,
  orderId: 9000000,
  item: { id: 'coins_100', price: 5, quantity: 100 },

  sendNotification(parameters) {
    return handlePayment(parameters, context);
  },

  async readQuantity() {
    const state = await store.read();
    return state.player.coins;
  },
};
