import { existsSync } from 'fs';
import { mkdir, rm } from 'fs/promises';
import { dirname, join } from 'path';
import type { GitInstallStrategy, ClaudeServerConfig } from '../types.js';
import { getServerInstallPath } from '../../utils/paths.js';
import { gitClone, gitPull, npmInstall, runCommand } from '../../utils/exec.js';

export function buildGitConfig(
  strategy: GitInstallStrategy,
  serverName: string,
  env?: string[]
): ClaudeServerConfig {
  const installPath = getServerInstallPath(serverName);
  const entrypoint = join(installPath, strategy.entrypoint);

  const config: ClaudeServerConfig = {
    command: 'node',
    args: [entrypoint],
  };

  if (env && env.length > 0) {
    config.env = {};
    for (const key of env) {
      const value = process.env[key];
      if (value) {
        config.env[key] = value;
      }
    }
  }

  return config;
}

export async function installGit(
  strategy: GitInstallStrategy,
  serverName: string
): Promise<{ success: boolean; message: string; installPath?: string }> {
  const installPath = getServerInstallPath(serverName);

  // Create parent directory if needed
  const parentDir = dirname(installPath);
  if (!existsSync(parentDir)) {
    await mkdir(parentDir, { recursive: true });
  }

  // Remove existing installation if present
  if (existsSync(installPath)) {
    await rm(installPath, { recursive: true, force: true });
  }

  try {
    // Clone the repository
    await gitClone(strategy.repository, installPath, strategy.branch);

    // Install dependencies
    await npmInstall(installPath);

    // Run build command if specified
    if (strategy.buildCommand) {
      await runCommand(strategy.buildCommand, installPath);
    } else {
      // Try npm run build as default
      try {
        await runCommand('npm run build', installPath);
      } catch {
        // Build script may not exist, that's ok
      }
    }

    // Verify entrypoint exists
    const entrypointPath = join(installPath, strategy.entrypoint);
    if (!existsSync(entrypointPath)) {
      return {
        success: false,
        message: `Build completed but entrypoint not found: ${strategy.entrypoint}`,
        installPath,
      };
    }

    return {
      success: true,
      message: `Successfully cloned and built ${serverName}`,
      installPath,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Failed to install: ${message}`,
    };
  }
}

export async function updateGit(
  strategy: GitInstallStrategy,
  serverName: string
): Promise<{ success: boolean; message: string }> {
  const installPath = getServerInstallPath(serverName);

  if (!existsSync(installPath)) {
    return {
      success: false,
      message: `Server not installed at ${installPath}`,
    };
  }

  try {
    // Pull latest changes
    await gitPull(installPath);

    // Reinstall dependencies
    await npmInstall(installPath);

    // Rebuild
    if (strategy.buildCommand) {
      await runCommand(strategy.buildCommand, installPath);
    } else {
      try {
        await runCommand('npm run build', installPath);
      } catch {
        // Build script may not exist
      }
    }

    return {
      success: true,
      message: `Successfully updated ${serverName}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Failed to update: ${message}`,
    };
  }
}

export async function uninstallGit(serverName: string): Promise<{ success: boolean; message: string }> {
  const installPath = getServerInstallPath(serverName);

  if (!existsSync(installPath)) {
    return {
      success: true,
      message: 'Installation directory does not exist',
    };
  }

  try {
    await rm(installPath, { recursive: true, force: true });
    return {
      success: true,
      message: `Removed installation at ${installPath}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Failed to remove installation: ${message}`,
    };
  }
}
