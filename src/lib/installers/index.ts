import type { ServerDefinition, ClaudeServerConfig, InstallResult, UninstallResult } from '../types.js';
import { backupClaudeConfig, addServerToConfig, removeServerFromConfig, isServerInConfig } from '../claude-config.js';
import { buildNpmConfig, installNpm, updateNpm } from './npm.js';
import { buildUvxConfig, installUvx, updateUvx } from './uvx.js';
import { buildGitConfig, installGit, updateGit, uninstallGit } from './git.js';
import { buildLocalConfig, installLocal, updateLocal } from './local.js';
import { buildRemoteConfig, installRemote, updateRemote } from './remote.js';

export function buildServerConfig(server: ServerDefinition): ClaudeServerConfig {
  const { install, env } = server;

  switch (install.type) {
    case 'npm':
      return buildNpmConfig(install, env);
    case 'uvx':
      return buildUvxConfig(install, env);
    case 'git':
      return buildGitConfig(install, server.name, env);
    case 'local':
      return buildLocalConfig(install, env);
    case 'remote':
      return buildRemoteConfig(install, env);
    default:
      throw new Error(`Unknown install type: ${(install as { type: string }).type}`);
  }
}

export async function installServer(server: ServerDefinition): Promise<InstallResult> {
  const { install, name } = server;

  // Check if already installed
  const alreadyInConfig = await isServerInConfig(name);
  if (alreadyInConfig) {
    return {
      success: true,
      message: `Server "${name}" is already installed in Claude Desktop config`,
      serverName: name,
      configUpdated: false,
      needsRestart: false,
    };
  }

  // Run type-specific installation
  let installResult: { success: boolean; message: string };

  switch (install.type) {
    case 'npm':
      installResult = await installNpm(install);
      break;
    case 'uvx':
      installResult = await installUvx(install);
      break;
    case 'git':
      installResult = await installGit(install, name);
      break;
    case 'local':
      installResult = await installLocal(install);
      break;
    case 'remote':
      installResult = await installRemote(install);
      break;
    default:
      return {
        success: false,
        message: `Unknown install type: ${(install as { type: string }).type}`,
        serverName: name,
        configUpdated: false,
        needsRestart: false,
      };
  }

  if (!installResult.success) {
    return {
      success: false,
      message: installResult.message,
      serverName: name,
      configUpdated: false,
      needsRestart: false,
    };
  }

  // Backup config before modification
  await backupClaudeConfig();

  // Build and add config
  const serverConfig = buildServerConfig(server);
  await addServerToConfig(name, serverConfig);

  return {
    success: true,
    message: `${installResult.message}. Added to Claude Desktop config. Please restart Claude Desktop to use this server.`,
    serverName: name,
    configUpdated: true,
    needsRestart: true,
  };
}

export async function uninstallServer(
  server: ServerDefinition,
  removeFiles: boolean = false
): Promise<UninstallResult> {
  const { install, name } = server;

  // Backup config before modification
  await backupClaudeConfig();

  // Remove from config
  const wasInConfig = await removeServerFromConfig(name);

  // Optionally remove files for git installs
  let filesRemoved = false;
  if (removeFiles && install.type === 'git') {
    const uninstallResult = await uninstallGit(name);
    filesRemoved = uninstallResult.success;
  }

  if (!wasInConfig && !filesRemoved) {
    return {
      success: true,
      message: `Server "${name}" was not in Claude Desktop config`,
      serverName: name,
      configUpdated: false,
      filesRemoved: false,
      needsRestart: false,
    };
  }

  const messages: string[] = [];
  if (wasInConfig) {
    messages.push('Removed from Claude Desktop config');
  }
  if (filesRemoved) {
    messages.push('Removed installation files');
  }
  messages.push('Please restart Claude Desktop for changes to take effect');

  return {
    success: true,
    message: messages.join('. '),
    serverName: name,
    configUpdated: wasInConfig,
    filesRemoved,
    needsRestart: wasInConfig,
  };
}

export async function updateServer(server: ServerDefinition): Promise<{ success: boolean; message: string }> {
  const { install, name } = server;

  switch (install.type) {
    case 'npm':
      return updateNpm(install);
    case 'uvx':
      return updateUvx(install);
    case 'git':
      return updateGit(install, name);
    case 'local':
      return updateLocal(install);
    case 'remote':
      return updateRemote(install);
    default:
      return {
        success: false,
        message: `Unknown install type: ${(install as { type: string }).type}`,
      };
  }
}
