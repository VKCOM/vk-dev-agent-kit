import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHECK_STATUS } from './utils.mjs';

const JSON_INDENT = 2;
const CLI_COMMAND = Object.freeze({ HELP: '--help', ADAPTER: '--adapter' });
const EXIT_CODE = Object.freeze({ PASS: 0, FAIL: 1 });

export class PaymentsCheckCli {
  _checkPurchases;

  constructor(checkPurchases) {
    this._checkPurchases = checkPurchases;
  }

  async run(argumentsList) {
    const { command, adapterPath } = this._parseArguments(argumentsList);

    if (command === CLI_COMMAND.HELP) {
      this._printHelp();

      return;
    }

    await this._runAdapter(adapterPath);
  }

  _parseArguments(argumentsList) {
    const [command, adapterPath, ...extraArguments] = argumentsList;

    if (command === CLI_COMMAND.HELP || command === undefined) {
      return { command: CLI_COMMAND.HELP };
    }

    if (command !== CLI_COMMAND.ADAPTER || !adapterPath || extraArguments.length > 0) {
      throw new Error('Unknown arguments; use --help');
    }

    return { command, adapterPath };
  }

  async _runAdapter(adapterPath) {
    const adapter = await import(pathToFileURL(resolve(adapterPath)).href);
    const report = await this._checkPurchases(adapter.default);

    console.log(JSON.stringify(report, null, JSON_INDENT));
    process.exitCode = report.status === CHECK_STATUS.PASS ? EXIT_CODE.PASS : EXIT_CODE.FAIL;
  }

  _printHelp() {
    console.log('Usage: node scripts/payments/payments-check.mjs --adapter ./test/payments-adapter.mjs');
    console.log('The adapter exports default options for checkVkPurchases().');
  }
}
