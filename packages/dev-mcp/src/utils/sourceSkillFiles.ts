import type { SkillFiles } from '@modelcontextprotocol/server/ext/skills';
import { nodeSkillFiles } from '@modelcontextprotocol/server/ext/skills/node';

const excludedDirectories = new Set(['node_modules', 'dist', '__pycache__']);

export function sourceSkillFiles(directory: string): SkillFiles {
  const files = nodeSkillFiles(directory);
  return {
    async list(path) {
      return (await files.list(path)).filter((entry) => !excludedDirectories.has(entry.name));
    },
    read: (path) => files.read(path),
  };
}
