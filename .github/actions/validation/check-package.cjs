const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { existsSync, readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const archive = 'dev-mcp.tgz';
execFileSync(process.execPath, ['scripts/check-changelog.mjs'], { stdio: 'inherit' });
const manifest = JSON.parse(
  execFileSync('tar', ['-xOf', archive, 'package/package.json'], { encoding: 'utf8' }),
);
const source = JSON.parse(readFileSync('packages/dev-mcp/package.json', 'utf8'));
const files = new Set(execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).split('\n'));

assert.equal(manifest.name, '@vkontakte/dev-mcp', 'The archive must contain @vkontakte/dev-mcp');
assert.equal(manifest.version, source.version, 'The archive version must match the workspace');
assert.notEqual(manifest.private, true, 'The MCP package must be publishable');
assert.equal(manifest.publishConfig?.access, 'public');
assert.equal(manifest.publishConfig?.registry, 'https://registry.npmjs.org/');
assert.equal(manifest.bin?.['dev-mcp'], './dist/cli.js');

for (const file of ['dist/cli.js', 'CHANGELOG.md', 'LICENSE', 'README.md']) {
  assert(files.has(`package/${file}`), `The archive is missing ${file}`);
}
assert.equal(
  execFileSync('tar', ['-xOf', archive, 'package/CHANGELOG.md'], { encoding: 'utf8' }),
  readFileSync('CHANGELOG.md', 'utf8'),
  'The archive changelog must match the repository',
);

const skills = readdirSync('packages/dev-skills').filter((name) =>
  existsSync(join('packages/dev-skills', name, 'SKILL.md')),
);
assert(skills.length > 0, 'The source skill catalog must not be empty');
for (const skill of skills) {
  assert(files.has(`package/dist/skills/${skill}/SKILL.md`), `The archive is missing ${skill}`);
}

console.log(`Validated ${manifest.name}@${manifest.version} and ${skills.length} bundled skills.`);
