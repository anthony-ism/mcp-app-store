#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import {
  listServersSchema,
  searchServersSchema,
  getServerDetailsSchema,
  listServersHandler,
  searchServersHandler,
  getServerDetailsHandler,
} from './tools/discovery.js';

import {
  installServerSchema,
  uninstallServerSchema,
  reinstallServerSchema,
  installServerHandler,
  uninstallServerHandler,
  reinstallServerHandler,
} from './tools/installation.js';

import {
  getInstalledServersSchema,
  getServerStatusSchema,
  getAppStoreVersionSchema,
  getInstalledVersionsSchema,
  getInstalledServersHandler,
  getServerStatusHandler,
  getAppStoreVersionHandler,
  getInstalledVersionsHandler,
} from './tools/status.js';

import {
  updateServerSchema,
  updateServerHandler,
} from './tools/management.js';

import {
  addToRegistrySchema,
  removeFromRegistrySchema,
  addToRegistryHandler,
  removeFromRegistryHandler,
} from './tools/registry.js';

import {
  setupGoogleAuthSchema,
  checkAuthStatusSchema,
  setupGoogleAuthHandler,
  checkAuthStatusHandler,
} from './tools/auth.js';

const server = new McpServer({
  name: 'mcp-app-store',
  version: '1.0.0',
});

// Discovery tools
server.tool(
  'list_servers',
  'List all MCP servers available in the registry with their installation status',
  listServersSchema.shape,
  async () => {
    const result = await listServersHandler();
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'search_servers',
  'Search for MCP servers by query string and/or tags',
  searchServersSchema.shape,
  async (args) => {
    const result = await searchServersHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'get_server_details',
  'Get detailed information about a specific MCP server',
  getServerDetailsSchema.shape,
  async (args) => {
    const result = await getServerDetailsHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

// Installation tools
server.tool(
  'install_server',
  'Install an MCP server and add it to Claude Desktop configuration',
  installServerSchema.shape,
  async (args) => {
    const result = await installServerHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'uninstall_server',
  'Remove an MCP server from Claude Desktop configuration',
  uninstallServerSchema.shape,
  async (args) => {
    const result = await uninstallServerHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'reinstall_server',
  'Reinstall an MCP server (uninstall then install). Useful for refreshing broken installations or re-running auth setup.',
  reinstallServerSchema.shape,
  async (args) => {
    const result = await reinstallServerHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

// Status tools
server.tool(
  'get_installed_servers',
  'List all MCP servers currently configured in Claude Desktop',
  getInstalledServersSchema.shape,
  async () => {
    const result = await getInstalledServersHandler();
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'get_server_status',
  'Check the installation status and configuration of a specific server',
  getServerStatusSchema.shape,
  async (args) => {
    const result = await getServerStatusHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'get_app_store_version',
  'Get the current version of mcp-app-store',
  getAppStoreVersionSchema.shape,
  async () => {
    const result = await getAppStoreVersionHandler();
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'get_installed_versions',
  'Get the versions of all installed MCP servers',
  getInstalledVersionsSchema.shape,
  async () => {
    const result = await getInstalledVersionsHandler();
    return { content: [{ type: 'text', text: result }] };
  }
);

// Management tools
server.tool(
  'update_server',
  'Update an installed MCP server to the latest version',
  updateServerSchema.shape,
  async (args) => {
    const result = await updateServerHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

// Registry tools
server.tool(
  'add_to_registry',
  'Add a custom MCP server definition to the local registry',
  addToRegistrySchema.shape,
  async (args) => {
    const result = await addToRegistryHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'remove_from_registry',
  'Remove an MCP server definition from the local registry',
  removeFromRegistrySchema.shape,
  async (args) => {
    const result = await removeFromRegistryHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

// Auth tools
server.tool(
  'setup_google_auth',
  'Set up Google authentication using gcloud application-default credentials. Opens browser for Google sign-in.',
  setupGoogleAuthSchema.shape,
  async () => {
    const result = await setupGoogleAuthHandler();
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'check_auth_status',
  'Check the configuration status of authentication providers (google, github, openai)',
  checkAuthStatusSchema.shape,
  async (args) => {
    const result = await checkAuthStatusHandler(args);
    return { content: [{ type: 'text', text: result }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
