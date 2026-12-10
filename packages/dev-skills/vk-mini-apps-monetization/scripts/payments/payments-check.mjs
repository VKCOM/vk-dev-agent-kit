import { pathToFileURL } from 'node:url';
import { PurchaseScenarios } from './scenarios.mjs';
import {
  CHECK_STATUS,
  assertCallbackReply,
  assertExpectedQuantity,
  assertOrderResponse,
  assertPersistedQuantity,
  classifyError,
  validateOptions,
} from './utils.mjs';

export { signVkNotification } from './notifications.mjs';

export class PaymentsChecker {
  _options;

  constructor(options) {
    validateOptions(options);

    this._options = options;
  }

  async check() {
    const report = { status: CHECK_STATUS.NOT_VERIFIED, checks: [] };
    const initialQuantity = await this._readInitialQuantity(report);

    if (initialQuantity === undefined) {
      return report;
    }

    const scenarios = new PurchaseScenarios(this._options, initialQuantity, this._createScenarioContext());

    return this._runChecks(scenarios.getChecks(), report);
  }

  _createScenarioContext() {
    return {
      sendNotification: this._sendNotification.bind(this),
      sendOrderNotification: this._sendOrderNotification.bind(this),
      settleOrderReply: this._settleOrderReply.bind(this),
    };
  }

  async _readInitialQuantity(report) {
    try {
      return await this._readQuantity();
    } catch (error) {
      report.reason = `Could not read initial test state: ${error.message}`;

      return undefined;
    }
  }

  async _readQuantity() {
    const quantity = await this._options.readQuantity();

    assertPersistedQuantity(quantity);

    return quantity;
  }

  async _sendNotification(parameters) {
    const reply = await this._options.sendNotification(structuredClone(parameters));

    assertCallbackReply(reply);

    return structuredClone(reply);
  }

  async _settleOrderReply(notification, initialReply) {
    let reply = initialReply;

    if (reply?.error?.critical === false) {
      reply = await this._sendNotification(notification);
    }

    assertOrderResponse(reply, Number(notification.order_id));

    return reply;
  }

  async _sendOrderNotification(notification) {
    const reply = await this._sendNotification(notification);

    return this._settleOrderReply(notification, reply);
  }

  async _runChecks(checks, report) {
    for (const check of checks) {
      const result = await this._runCheck(check);

      report.status = result.status;
      report.checks.push(result);

      if (result.status !== CHECK_STATUS.PASS) {
        return report;
      }
    }

    return report;
  }

  async _runCheck({ name, expectedQuantity, execute }) {
    const result = { name, expectedQuantity };

    try {
      result.reply = await execute();
      result.actualQuantity = await this._readQuantity();
      assertExpectedQuantity(result.actualQuantity, expectedQuantity);
      result.status = CHECK_STATUS.PASS;
    } catch (error) {
      result.status = classifyError(error);
      result.reason = error.message;
    }

    return result;
  }
}

export async function checkVkPurchases(options) {
  return new PaymentsChecker(options).check();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { PaymentsCheckCli } = await import('./cli.mjs');

    await new PaymentsCheckCli(checkVkPurchases).run(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
