import pkg from '../package.json' with { type: 'json' };

export const packageInfo = { name: pkg.name, version: pkg.version } as const;
