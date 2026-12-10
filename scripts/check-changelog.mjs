import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function validateChangelog(changelog, version) {
  const sections = changelog
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/^##[\t ]+/m)
    .slice(1);
  const matching = sections.filter((section) => {
    const heading = section.split(/\r?\n/, 1)[0];
    const release = heading.match(/^\[([^\]]+)\](?:[\t ]+-[\t ]+\d{4}-\d{2}-\d{2})?[\t ]*$/);
    return release?.[1] === version;
  });

  assert.equal(
    matching.length,
    1,
    `CHANGELOG.md must contain exactly one "## [${version}]" section.`,
  );
  const body = matching[0].slice(matching[0].indexOf('\n') + 1);
  const changes = [...body.matchAll(/^[\t ]*[-*][\t ]+(.+)$/gm)];
  assert(
    changes.some((change) => {
      const text = change[1].trim();
      return text.length > 0 && !/^(?:TODO\b|TBD\b|\.{3}$|…$)/i.test(text);
    }),
    `Describe the changes for ${version} as a list in CHANGELOG.md.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const manifest = JSON.parse(
      await readFile(new URL('../packages/dev-mcp/package.json', import.meta.url), 'utf8'),
    );
    const changelog = await readFile(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
    validateChangelog(changelog, manifest.version);
    console.log(`Validated CHANGELOG.md for ${manifest.name}@${manifest.version}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
