import { z } from 'zod';
import { listServers, searchServers, getServer } from '../lib/registry.js';
import { isServerInConfig } from '../lib/claude-config.js';
import type { ServerDefinition } from '../lib/types.js';

export const listServersSchema = z.object({});

export const searchServersSchema = z.object({
  query: z.string().optional().describe('Search term to match against server names and descriptions'),
  tags: z.array(z.string()).optional().describe('Filter by tags (e.g., ["cooking", "ai"])'),
});

export const getServerDetailsSchema = z.object({
  name: z.string().describe('The name of the server to get details for'),
});

async function formatServerSummary(server: ServerDefinition): Promise<string> {
  const installed = await isServerInConfig(server.name);
  const status = installed ? '[INSTALLED]' : '[NOT INSTALLED]';
  return `${status} ${server.name} - ${server.description}`;
}

export async function listServersHandler(): Promise<string> {
  const servers = await listServers();

  if (servers.length === 0) {
    return 'No servers found in the registry.';
  }

  const lines = await Promise.all(servers.map(formatServerSummary));
  return `Available MCP Servers (${servers.length}):\n\n${lines.join('\n')}`;
}

export async function searchServersHandler(args: z.infer<typeof searchServersSchema>): Promise<string> {
  const { query, tags } = args;
  const servers = await searchServers(query, tags);

  if (servers.length === 0) {
    const searchTerms: string[] = [];
    if (query) searchTerms.push(`query: "${query}"`);
    if (tags && tags.length > 0) searchTerms.push(`tags: [${tags.join(', ')}]`);
    return `No servers found matching ${searchTerms.join(' and ')}.`;
  }

  const lines = await Promise.all(servers.map(formatServerSummary));
  return `Search Results (${servers.length}):\n\n${lines.join('\n')}`;
}

export async function getServerDetailsHandler(args: z.infer<typeof getServerDetailsSchema>): Promise<string> {
  const server = await getServer(args.name);

  if (!server) {
    return `Server "${args.name}" not found in the registry.`;
  }

  const installed = await isServerInConfig(server.name);
  const status = installed ? 'INSTALLED' : 'NOT INSTALLED';

  const lines = [
    `Name: ${server.name}`,
    `Status: ${status}`,
    `Description: ${server.description}`,
    `Version: ${server.version}`,
    `Install Type: ${server.install.type}`,
  ];

  if (server.author) {
    lines.push(`Author: ${server.author}`);
  }

  if (server.homepage) {
    lines.push(`Homepage: ${server.homepage}`);
  }

  if (server.tools && server.tools.length > 0) {
    lines.push(`Tools: ${server.tools.join(', ')}`);
  }

  if (server.tags && server.tags.length > 0) {
    lines.push(`Tags: ${server.tags.join(', ')}`);
  }

  if (server.env && server.env.length > 0) {
    lines.push(`Required Environment Variables: ${server.env.join(', ')}`);
  }

  // Add install-specific details
  switch (server.install.type) {
    case 'npm':
      lines.push(`Package: ${server.install.package}`);
      break;
    case 'uvx':
      lines.push(`Package: ${server.install.package}`);
      break;
    case 'git':
      lines.push(`Repository: ${server.install.repository}`);
      if (server.install.branch) {
        lines.push(`Branch: ${server.install.branch}`);
      }
      break;
    case 'local':
      lines.push(`Path: ${server.install.path}`);
      break;
    case 'remote':
      lines.push(`URL: ${server.install.url}`);
      lines.push(`Transport: ${server.install.transport}`);
      break;
  }

  return lines.join('\n');
}
