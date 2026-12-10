import { Options, run } from './common.mjs';
import { CopyCheck, LottieCheck } from './text-and-lottie.mjs';
import { ImageCheck } from './images.mjs';
import { VideoCheck } from './video.mjs';

const MODES = {
  copy: { checker: CopyCheck, names: ['min-chars', 'max-chars'], flags: ['single-line'] },
  image: { checker: ImageCheck, names: ['width', 'height', 'formats'] },
  lottie: { checker: LottieCheck, names: ['width', 'height'] },
  video: { checker: VideoCheck, names: ['width', 'height', 'codec', 'min-seconds', 'max-seconds'] },
};

await run(async () => {
  const mode = MODES[process.argv[2]];

  if (!mode) throw new Error('Usage: check.mjs copy|image|lottie|video --file <path> ...');

  const options = new Options(process.argv.slice(3), ['file', 'max-bytes', ...mode.names], mode.flags);

  return new mode.checker(options).check();
});
