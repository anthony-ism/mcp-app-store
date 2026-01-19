import { z } from 'zod';
import { existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { listServersInConfig, getServerFromConfig, readClaudeConfig } from '../lib/claude-config.js';
import { getServer, serverExists } from '../lib/registry.js';
import { getServerInstallPath, expandPath } from '../utils/paths.js';
import type { ServerStatus } from '../lib/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const getInstalledServersSchema = z.object({});

export const getServerStatusSchema = z.object({
  name: z.string().describe('The name of the server to check status for'),
});

export async function getInstalledServersHandler(): Promise<string> {
  const claudeConfig = await readClaudeConfig();
  const serverNames = Object.keys(claudeConfig.mcpServers || {});

  if (serverNames.length === 0) {
    return 'No MCP servers are currently configured in Claude Desktop.';
  }

  const lines = ['Installed MCP Servers:', ''];

  for (const name of serverNames) {
    const config = claudeConfig.mcpServers![name];
    const inRegistry = await serverExists(name);

    let details = '';
    if (config.command) {
      details = `command: ${config.command} ${(config.args || []).join(' ')}`;
    } else if (config.url) {
      details = `url: ${config.url}`;
    }

    const registryStatus = inRegistry ? '' : ' (not in registry)';
    lines.push(`- ${name}${registryStatus}`);
    lines.push(`  ${details}`);
  }

  return lines.join('\n');
}

export async function getServerStatusHandler(args: z.infer<typeof getServerStatusSchema>): Promise<string> {
  const { name } = args;

  const inRegistry = await serverExists(name);
  const configEntry = await getServerFromConfig(name);
  const inClaudeConfig = configEntry !== null;

  const status: ServerStatus = {
    name,
    inRegistry,
    installed: inClaudeConfig,
    inClaudeConfig,
  };

  // Check install path for registry servers
  if (inRegistry) {
    const server = await getServer(name);
    if (server) {
      if (server.install.type === 'git') {
        const installPath = getServerInstallPath(name);
        status.installPath = installPath;
        status.pathExists = existsSync(installPath);
      } else if (server.install.type === 'local') {
        const localPath = expandPath(server.install.path);
        status.installPath = localPath;
        status.pathExists = existsSync(localPath);

        // Also check entrypoint
        const entrypointPath = join(localPath, server.install.entrypoint);
        if (!existsSync(entrypointPath)) {
          status.pathExists = false;
        }
      }
    }
  }

  const lines = [
    `Server: ${name}`,
    `In Registry: ${status.inRegistry ? 'Yes' : 'No'}`,
    `In Claude Config: ${status.inClaudeConfig ? 'Yes' : 'No'}`,
  ];

  if (status.installPath) {
    lines.push(`Install Path: ${status.installPath}`);
    lines.push(`Path Exists: ${status.pathExists ? 'Yes' : 'No'}`);
  }

  if (inClaudeConfig && configEntry) {
    lines.push('');
    lines.push('Claude Desktop Configuration:');
    if (configEntry.command) {
      lines.push(`  Command: ${configEntry.command}`);
      if (configEntry.args) {
        lines.push(`  Args: ${configEntry.args.join(' ')}`);
      }
    }
    if (configEntry.url) {
      lines.push(`  URL: ${configEntry.url}`);
    }
    if (configEntry.env) {
      const envKeys = Object.keys(configEntry.env);
      if (envKeys.length > 0) {
        lines.push(`  Environment: ${envKeys.join(', ')}`);
      }
    }
  }

  return lines.join('\n');
}

export const getAppStoreVersionSchema = z.object({});

export const getInstalledVersionsSchema = z.object({});

function readPackageVersion(packageJsonPath: string): string | null {
  try {
    if (existsSync(packageJsonPath)) {
      const content = readFileSync(packageJsonPath, 'utf-8');
      const pkg = JSON.parse(content);
      return pkg.version || null;
    }
  } catch {
    // Ignore errors
  }
  return null;
}

export async function getAppStoreVersionHandler(): Promise<string> {
  // Read mcp-app-store's own package.json
  const packageJsonPath = join(__dirname, '..', '..', 'package.json');
  const version = readPackageVersion(packageJsonPath);

  if (version) {
    return `mcp-app-store v${version}`;
  }

  return 'mcp-app-store version unknown';
}

export async function getInstalledVersionsHandler(): Promise<string> {
  const claudeConfig = await readClaudeConfig();
  const serverNames = Object.keys(claudeConfig.mcpServers || {});

  if (serverNames.length === 0) {
    return 'No MCP servers are currently installed.';
  }

  const lines = ['Installed MCP Server Versions:', ''];

  for (const name of serverNames) {
    const server = await getServer(name);
    let version = 'unknown';
    let source = '';

    if (server) {
      // Try to get version from installed package.json
      let installPath: string | null = null;

      if (server.install.type === 'local') {
        installPath = expandPath(server.install.path);
      } else if (server.install.type === 'git') {
        installPath = getServerInstallPath(name);
      }

      if (installPath) {
        const pkgVersion = readPackageVersion(join(installPath, 'package.json'));
        if (pkgVersion) {
          version = pkgVersion;
          source = ' (from package.json)';
        }
      }

      // Fall back to registry version
      if (version === 'unknown' && server.version) {
        version = server.version;
        source = ' (from registry)';
      }
    }

    lines.push(`- ${name}: v${version}${source}`);
  }

  return lines.join('\n');
}
