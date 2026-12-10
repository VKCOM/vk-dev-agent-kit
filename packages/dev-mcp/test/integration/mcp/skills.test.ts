import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { SkillsClient, SKILLS_EXTENSION_ID } from '@modelcontextprotocol/client/ext/skills';

const cliPath = fileURLToPath(new URL('../../../dist/cli.js', import.meta.url));
const packageRoot = fileURLToPath(new URL('../../..', import.meta.url));
const clients: Client[] = [];
const skillNames = [
  'vk-mini-apps-launch-security',
  'vk-mini-apps-moderation-precheck',
  'vk-mini-apps-monetization',
  'vk-mini-apps-platform-feedback',
  'vk-mini-apps-publication-assets',
  'vk-mini-apps-roadmap',
  'vk-mini-apps-sdk-integration',
];

afterEach(async () => {
  await Promise.allSettled(clients.splice(0).map((client) => client.close()));
});

async function connect(era: 'legacy' | 'modern') {
  const client = new Client(
    { name: 'skills-integration-client', version: '1.0.0' },
    {
      capabilities: { extensions: { [SKILLS_EXTENSION_ID]: {} } },
      versionNegotiation: {
        mode: era === 'modern' ? { pin: '2026-07-28' } : 'legacy',
      },
    },
  );
  clients.push(client);
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [cliPath, 'serve'],
    cwd: packageRoot,
    env: {
      ...Object.fromEntries(
        Object.entries(process.env).filter(
          (entry): entry is [string, string] => entry[1] !== undefined,
        ),
      ),
      VK_DOCS_MCP_KEYCHAIN_SERVICE: 'dev-mcp-test-do-not-access',
    },
    stderr: 'pipe',
  });
  const errors: Error[] = [];
  client.onerror = (error) => errors.push(error);
  await client.connect(transport);
  return { client, skills: new SkillsClient(client), errors };
}

describe.each(['legacy', 'modern'] as const)('bundled skills over %s stdio', (era) => {
  it('serves the complete native catalog without changing documentation tools or requiring sign-in', async () => {
    const { client, skills, errors } = await connect(era);

    expect(client.getProtocolEra()).toBe(era);
    expect(skills.supported).toBe(true);
    const listing = await skills.list();
    expect(listing.invalid).toEqual([]);
    expect(listing.skills.map((skill) => skill.frontmatter.name).sort()).toEqual(skillNames);
    for (const skill of listing.skills) {
      expect(skill.resources).not.toBe('dynamic');
      expect(skill.uri).toBe(`skill://${skill.frontmatter.name}/SKILL.md`);
    }

    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'vk_auth_login',
      'vk_auth_status',
      'vk_docs_get_page',
      'vk_docs_search',
    ]);
    const pageTool = tools.find((tool) => tool.name === 'vk_docs_get_page');
    expect(pageTool?.inputSchema.required).toContain('page_id');
    expect(errors).toEqual([]);
  });

  it('gets metadata and verifies instructions, references and executable helper files', async () => {
    const { skills, errors } = await connect(era);
    const { skill } = await skills.get('skill://vk-mini-apps-sdk-integration/SKILL.md');
    const instructions = await skills.read(skill);
    expect(instructions.verified).toBe(true);
    expect(instructions.frontmatter?.name).toBe('vk-mini-apps-sdk-integration');
    expect(instructions.text).toContain('# VK Mini Apps SDK Integration');

    const reference = await skills.read(skill, 'references/bridge.md');
    expect(reference.verified).toBe(true);
    expect(reference.text).toContain('VKWebAppInit');

    const helper = await skills.read(skill, 'scripts/bridge-simulator.mjs');
    expect(helper.verified).toBe(true);
    expect(helper.text).toContain('export');

    const { skill: publication } = await skills.get(
      'skill://vk-mini-apps-publication-assets/SKILL.md',
    );
    const runtime = await skills.read(publication, 'package.json');
    expect(runtime.verified).toBe(true);
    expect(JSON.parse(runtime.text ?? '').dependencies.sharp).toBeDefined();
    expect(errors).toEqual([]);
  });

  it('refuses resources outside the bundled catalog', async () => {
    const { client } = await connect(era);

    await expect(
      client.readResource({ uri: 'skill://vk-mini-apps-sdk-integration/%2e%2e/package.json' }),
    ).rejects.toThrow();
    await expect(client.readResource({ uri: 'file:///etc/passwd' })).rejects.toThrow();
  });
});
