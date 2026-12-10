import { Options, run } from './common.mjs';
import { ImageExport } from './images.mjs';

await run(async () => {
  const options = new Options(process.argv.slice(2),
    ['file', 'out', 'width', 'height', 'fit', 'background']);

  return new ImageExport(options).export();
});
