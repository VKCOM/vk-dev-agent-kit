import { FileCheck, expectRange } from './common.mjs';

export class CopyCheck extends FileCheck {
  check() {
    const text = this.text();
    const characters = [...text].length;
    const result = this.result('copy', { characters, utf16Units: text.length });

    expectRange(result, characters, this._options.integer('min-chars', false, 0),
      this._options.integer('max-chars', true, 0), 'Unicode characters');
    if (this._options.values['single-line']) {
      result.expect(!/[\r\n\u2028\u2029]/u.test(text), 'Single line');
    }

    return result.report();
  }
}

export class LottieCheck extends FileCheck {
  check() {
    const data = JSON.parse(this.text());

    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('A Lottie object is required');

    const result = this.result('lottie', { width: data.w, height: data.h, framesPerSecond: data.fr });

    this._checkStructure(result, data);
    result.expect(data.w === this._options.integer('width', true), 'Composition width');
    result.expect(data.h === this._options.integer('height', true), 'Composition height');

    return result.report();
  }

  _checkStructure(result, data) {
    result.expect(typeof data.v === 'string' && data.v.length > 0, 'Lottie version is set');
    result.expect(Array.isArray(data.layers), 'layers is an array');
    result.expect(Number.isFinite(data.fr) && data.fr > 0, 'fr > 0');
    result.expect(Number.isFinite(data.ip) && Number.isFinite(data.op) && data.op > data.ip, 'op > ip');
    result.facts.previewVerified = false;
    result.facts.clientVerified = false;
  }
}
