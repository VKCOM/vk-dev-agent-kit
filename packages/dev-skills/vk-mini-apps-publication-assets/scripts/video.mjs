import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { FileCheck, Unavailable, expectRange } from './common.mjs';

const PROBE_TIMEOUT_MS = 20000;
const DECODE_TIMEOUT_MS = 60000;
const OUTPUT_LIMIT = 1048576;

class MediaCommand {
  run(command, args, timeout) {
    const result = spawnSync(command, args, { encoding: 'utf8', timeout, maxBuffer: OUTPUT_LIMIT });

    if (result.error?.code === 'ENOENT') throw new Unavailable(`${command} is required`);
    if (result.error?.code === 'ETIMEDOUT') throw new Unavailable(`${command}: check timed out`);
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`${command}: ${result.stderr.trim() || 'check failed'}`);

    return result.stdout;
  }
}

export class VideoCheck extends FileCheck {
  check() {
    const command = new MediaCommand();
    const probe = command.run('ffprobe', ['-v', 'error', '-show_streams', '-show_format',
      '-of', 'json', resolve(this._file)], PROBE_TIMEOUT_MS);
    const data = JSON.parse(probe);
    const stream = data.streams?.find(item => item.codec_type === 'video'
      && item.disposition?.attached_pic !== 1);

    if (!stream) throw new Error('No video stream other than cover art');
    if (!Number.isInteger(stream.index) || stream.index < 0) {
      throw new Error('Invalid video stream index');
    }

    command.run('ffmpeg', ['-v', 'error', '-xerror', '-i', resolve(this._file),
      '-map', `0:${stream.index}`, '-f', 'null', '-'], DECODE_TIMEOUT_MS);

    return this._report(data, stream);
  }

  _report(data, stream) {
    const seconds = this._duration(stream);
    const result = this.result('video', { width: stream.width, height: stream.height,
      codec: stream.codec_name, streamIndex: stream.index, seconds,
      container: data.format?.format_name, videoDecoded: true });

    result.expect(Number.isFinite(seconds) && seconds > 0, 'Duration is known and > 0');
    this._checkDimensions(result, stream);
    expectRange(result, seconds, this._options.number('min-seconds'),
      this._options.number('max-seconds'), 'Seconds');

    return result.report();
  }

  _duration(stream) {
    const seconds = Number(stream.duration ?? NaN);

    if (Number.isFinite(seconds)) return seconds;

    const ticks = Number(stream.duration_ts ?? NaN);
    const [numerator, denominator] = String(stream.time_base ?? '').split('/').map(Number);
    const fromTicks = ticks * numerator / denominator;

    if (Number.isFinite(ticks) && Number.isFinite(numerator) && numerator > 0
      && Number.isFinite(denominator) && denominator > 0 && Number.isFinite(fromTicks)) {
      return fromTicks;
    }

    throw new Unavailable('Video stream duration is unavailable');
  }

  _checkDimensions(result, stream) {
    for (const name of ['width', 'height']) {
      const expected = this._options.integer(name);

      if (expected !== undefined) result.expect(stream[name] === expected, `${name} = ${expected}`);
    }

    const codec = this._options.text('codec');

    if (codec) result.expect(stream.codec_name === codec, `Codec ${codec}`);
  }
}
