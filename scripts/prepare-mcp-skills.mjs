import { copyFile, cp, mkdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SkillsExtension } from '@modelcontextprotocol/server/ext/skills';
import { loadSkills, nodeSkillFiles } from '@modelcontextprotocol/server/ext/skills/node';

const source = fileURLToPath(new URL('../packages/dev-skills/', import.meta.url));
const destination = fileURLToPath(new URL('../packages/dev-mcp/dist/skills/', import.meta.url));
const excluded = new Set(['node_modules', 'dist', '__pycache__']);

const files = nodeSkillFiles(source);
const catalog = await SkillsExtension.load(
  {
    list: async (path) => (await files.list(path)).filter((entry) => !excluded.has(entry.name)),
    read: (path) => files.read(path),
  },
  { strict: true },
);

if (catalog.entries.length === 0) {
  throw new Error('No English skills found.');
}

if (!process.argv.includes('--check')) {
  await rm(destination, { recursive: true, force: true });
  await mkdir(destination, { recursive: true });
  for (const skill of catalog.entries) {
    const name = skill.frontmatter.name;
    await cp(join(source, name), join(destination, name), {
      recursive: true,
      filter: (path) => !basename(path).startsWith('.') && !excluded.has(basename(path)),
    });
  }

  const bundled = await loadSkills(destination, { strict: true });

  if (JSON.stringify(bundled.entries) !== JSON.stringify(catalog.entries)) {
    throw new Error('Bundled skill catalog differs from the source.');
  }

  await copyFile(
    new URL('../CHANGELOG.md', import.meta.url),
    new URL('../packages/dev-mcp/CHANGELOG.md', import.meta.url),
  );
}

console.log(`Validated ${catalog.entries.length} English skills.`);
