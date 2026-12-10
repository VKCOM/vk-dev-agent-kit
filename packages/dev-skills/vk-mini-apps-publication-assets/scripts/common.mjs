import { readFileSync, statSync } from 'node:fs';
import { parseArgs } from 'node:util';

export class Unavailable extends Error {}

export class Options {
  constructor(args, names, flags = []) {
    const strings = names.map(name => [name, { type: 'string' }]);
    const booleans = flags.map(name => [name, { type: 'boolean' }]);

    this.values = parseArgs({ args, options: Object.fromEntries([...strings, ...booleans]) }).values;
  }

  text(name, required = false) {
    const value = this.values[name];

    if (required && !value) throw new Error(`--${name} is required`);

    return value;
  }

  integer(name, required = false, minimum = 1) {
    const value = this.text(name, required);

    if (value === undefined) return undefined;
    if (!/^\d+$/.test(value)) throw new Error(`--${name}: an integer is required`);
    if (!Number.isSafeInteger(Number(value)) || Number(value) < minimum) {
      throw new Error(`--${name}: number must be >= ${minimum}`);
    }

    return Number(value);
  }

  number(name) {
    const value = this.text(name);
    const number = Number(value);

    if (value === undefined) return undefined;
    if (!value.trim() || !Number.isFinite(number) || number < 0) {
      throw new Error(`--${name}: a nonnegative number is required`);
    }

    return number;
  }
}

export class Result {
  constructor(kind, file, facts = {}) {
    this.kind = kind;
    this.file = file;
    this.facts = facts;
    this.checks = [];
  }

  expect(condition, requirement) {
    this.checks.push({ requirement, status: condition ? 'pass' : 'fail' });
  }

  report() {
    const status = this.checks.some(check => check.status === 'fail') ? 'fail' : 'pass';

    return { status, kind: this.kind, file: this.file, facts: this.facts, checks: this.checks };
  }
}

export class FileCheck {
  constructor(options) {
    this._options = options;
    this._file = options.text('file', true);
    this._bytes = statSync(this._file).size;

    if (!statSync(this._file).isFile()) throw new Error('Expected a file');
  }

  result(kind, facts = {}) {
    const result = new Result(kind, this._file, { bytes: this._bytes, ...facts });
    const maximum = this._options.integer('max-bytes');

    if (maximum !== undefined) result.expect(this._bytes <= maximum, `Size <= ${maximum} bytes`);

    return result;
  }

  text() {
    const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

    return decoder.decode(readFileSync(this._file));
  }
}

export function expectRange(result, actual, minimum, maximum, unit) {
  if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
    throw new Error(`Minimum ${unit} exceeds maximum`);
  }
  if (minimum !== undefined) result.expect(actual >= minimum, `${unit} >= ${minimum}`);
  if (maximum !== undefined) result.expect(actual <= maximum, `${unit} <= ${maximum}`);
}

export async function run(task) {
  try {
    const result = await task();

    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === 'pass' ? 0 : 1;
  } catch (error) {
    const status = error instanceof Unavailable ? 'not_verified' : 'fail';

    console.log(JSON.stringify({ status, error: error.message }, null, 2));
    process.exitCode = status === 'not_verified' ? 2 : 1;
  }
}
