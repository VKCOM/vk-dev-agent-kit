import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { FileCheck, Result, Unavailable } from './common.mjs';

const require = createRequire(import.meta.url);
const INPUT_PIXEL_LIMIT = 64000000;
const EXPORT_FORMATS = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg' };
const FITS = ['exact', 'contain', 'cover'];

function sharp() {
  try {
    return require('sharp');
  } catch {
    throw new Unavailable('sharp is required: npm ci --prefix "<skill folder>" --omit=dev');
  }
}

async function inspect(image, decode = false) {
  try {
    const metadata = await image.metadata();

    if (decode) await image.raw().toBuffer();

    return metadata;
  } catch (error) {
    if (/pixel limit/i.test(error.message)) throw new Unavailable(error.message);
    throw error;
  }
}

export class ImageCheck extends FileCheck {
  async check() {
    const image = sharp()(this._file, { animated: true, limitInputPixels: INPUT_PIXEL_LIMIT });
    const metadata = await inspect(image, true);
    const facts = this._facts(metadata);
    const result = this.result('image', facts);

    this._checkDimensions(result, facts);

    return result.report();
  }

  _facts(metadata) {
    return { format: metadata.format, width: metadata.width,
      height: metadata.pageHeight ?? metadata.height, pages: metadata.pages ?? 1,
      orientation: metadata.orientation ?? 1 };
  }

  _checkDimensions(result, facts) {
    const formats = this._options.text('formats', true).toLowerCase().split(',');

    if (formats.some(format => !['png', 'jpeg', 'gif'].includes(format))) {
      throw new Error('--formats: specify png,jpeg,gif or a required subset');
    }
    result.expect(formats.includes(facts.format), `Format: ${formats.join(', ')}`);
    result.expect(facts.width === this._options.integer('width', true), 'File width');
    result.expect(facts.height === this._options.integer('height', true), 'File height');
  }
}

export class ImageExport {
  constructor(options) {
    this._options = options;
    this._input = options.text('file', true);
    this._output = options.text('out', true);
    this._width = options.integer('width', true);
    this._height = options.integer('height', true);
    this._fit = options.text('fit', true);
    this._format = EXPORT_FORMATS[extname(this._output).toLowerCase()];

    if (!this._format || !FITS.includes(this._fit)) throw new Error('PNG/JPEG and fit exact/contain/cover are required');
    if (resolve(this._input) === resolve(this._output)) throw new Error('Source and export must be different');
  }

  async export() {
    const image = sharp()(this._input, { limitInputPixels: INPUT_PIXEL_LIMIT });
    const metadata = await inspect(image);
    const source = this._sourceSize(metadata);

    if ((metadata.pages ?? 1) !== 1) throw new Error('Multipage/animated source: select a frame separately');
    this._checkAspect(source);

    const { data, info } = await this._render(image);

    mkdirSync(dirname(this._output), { recursive: true });
    writeFileSync(this._output, data, { flag: 'wx' });

    return this._report(source, info, metadata.format);
  }

  _sourceSize(metadata) {
    const rotated = metadata.orientation >= 5 && metadata.orientation <= 8;

    return rotated ? { width: metadata.height, height: metadata.width }
      : { width: metadata.width, height: metadata.height };
  }

  _checkAspect(source) {
    if (this._fit === 'exact' && source.width * this._height !== source.height * this._width) {
      throw new Error('Aspect ratios differ: recompose or explicitly choose contain/cover');
    }
    if (this._fit === 'contain' && !this._options.text('background')) {
      throw new Error('For contain, specify --background, such as transparent or #ffffff');
    }
  }

  async _render(image) {
    const background = this._options.text('background') ?? '#ffffff';
    const resize = { width: this._width, height: this._height, background,
      fit: this._fit === 'exact' ? 'fill' : this._fit };
    const pipeline = image.rotate().resize(resize);

    if (this._format === 'jpeg') pipeline.flatten({ background });

    return pipeline.toFormat(this._format).toBuffer({ resolveWithObject: true });
  }

  _report(source, info, sourceFormat) {
    const ratios = [this._width / source.width, this._height / source.height];
    const scale = this._fit === 'contain' ? Math.min(...ratios) : Math.max(...ratios);
    const upscaled = sourceFormat !== 'svg' && scale > 1;
    const result = new Result('export', this._output, { width: info.width, height: info.height,
      format: info.format, bytes: info.size, fit: this._fit, source, upscaled });

    result.expect(info.width === this._width && info.height === this._height, 'Export dimensions');

    return result.report();
  }
}
