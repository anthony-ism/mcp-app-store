import { z } from 'zod';
import { addServer, removeServer, serverExists } from '../lib/registry.js';
import type { ServerDefinition, InstallStrategy } from '../lib/types.js';

const installStrategySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('npm'),
    package: z.string().describe('The npm package name'),
  }),
  z.object({
    type: z.literal('uvx'),
    package: z.string().describe('The Python package name'),
  }),
  z.object({
    type: z.literal('git'),
    repository: z.string().describe('The git repository URL'),
    branch: z.string().optional().describe('The branch to clone'),
    buildCommand: z.string().optional().describe('Custom build command'),
    entrypoint: z.string().describe('Path to the entry point relative to the repo root'),
  }),
  z.object({
    type: z.literal('local'),
    path: z.string().describe('The local path to the server'),
    entrypoint: z.string().describe('Path to the entry point relative to the server path'),
  }),
  z.object({
    type: z.literal('remote'),
    url: z.string().describe('The URL of the remote server'),
    transport: z.enum(['sse', 'http', 'bridge']).describe('The transport type'),
  }),
]);

export const addToRegistrySchema = z.object({
  name: z.string().describe('The unique name for this server'),
  description: z.string().describe('A description of what this server does'),
  version: z.string().default('1.0.0').describe('The version of the server'),
  install: installStrategySchema.describe('Installation configuration'),
  env: z.array(z.string()).optional().describe('Required environment variable names'),
  tools: z.array(z.string()).optional().describe('List of tools provided by this server'),
  tags: z.array(z.string()).optional().describe('Tags for categorization and search'),
  homepage: z.string().optional().describe('URL to the project homepage'),
  author: z.string().optional().describe('Author name'),
});

export const removeFromRegistrySchema = z.object({
  name: z.string().describe('The name of the server to remove from the registry'),
});

export async function addToRegistryHandler(args: z.infer<typeof addToRegistrySchema>): Promise<string> {
  const exists = await serverExists(args.name);

  const server: ServerDefinition = {
    name: args.name,
    description: args.description,
    version: args.version,
    install: args.install as InstallStrategy,
    env: args.env,
    tools: args.tools,
    tags: args.tags,
    homepage: args.homepage,
    author: args.author,
  };

  await addServer(server);

  if (exists) {
    return `Updated existing server "${args.name}" in the registry.`;
  }

  return `Added server "${args.name}" to the registry. You can now install it using install_server.`;
}

export async function removeFromRegistryHandler(args: z.infer<typeof removeFromRegistrySchema>): Promise<string> {
  const removed = await removeServer(args.name);

  if (!removed) {
    return `Server "${args.name}" was not found in the registry.`;
  }

  return `Removed server "${args.name}" from the registry. Note: This does not uninstall the server from Claude Desktop.`;
}
