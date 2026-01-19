import { existsSync } from 'fs';
import { join } from 'path';
import type { LocalInstallStrategy, ClaudeServerConfig } from '../types.js';
import { expandPath } from '../../utils/paths.js';
import { exec } from '../../utils/exec.js';

export function buildLocalConfig(strategy: LocalInstallStrategy, env?: string[]): ClaudeServerConfig {
  const expandedPath = expandPath(strategy.path);
  const entrypoint = join(expandedPath, strategy.entrypoint);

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

export async function installLocal(
  strategy: LocalInstallStrategy
): Promise<{ success: boolean; message: string; installPath?: string }> {
  const expandedPath = expandPath(strategy.path);
  const entrypointPath = join(expandedPath, strategy.entrypoint);

  // Validate that the path exists
  if (!existsSync(expandedPath)) {
    return {
      success: false,
      message: `Local path does not exist: ${expandedPath}`,
    };
  }

  // Validate that the entrypoint exists
  if (!existsSync(entrypointPath)) {
    return {
      success: false,
      message: `Entrypoint not found: ${entrypointPath}. You may need to build the project first.`,
    };
  }

  return {
    success: true,
    message: `Local server ready at ${expandedPath}`,
    installPath: expandedPath,
  };
}

export async function updateLocal(
  strategy: LocalInstallStrategy
): Promise<{ success: boolean; message: string }> {
  const expandedPath = expandPath(strategy.path);

  if (!existsSync(expandedPath)) {
    return {
      success: false,
      message: `Local path does not exist: ${expandedPath}`,
    };
  }

  // Check if this is a git repo
  const gitDir = join(expandedPath, '.git');
  if (existsSync(gitDir)) {
    try {
      // Pull latest changes
      await exec('git pull', { cwd: expandedPath });

      // Check for package.json to determine if we need to rebuild
      const packageJson = join(expandedPath, 'package.json');
      if (existsSync(packageJson)) {
        await exec('npm install', { cwd: expandedPath });
        await exec('npm run build', { cwd: expandedPath });
        return {
          success: true,
          message: `Updated local server: git pull + npm install + build completed at ${expandedPath}`,
        };
      }

      return {
        success: true,
        message: `Updated local server: git pull completed at ${expandedPath}`,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        message: `Failed to update local server: ${errorMessage}`,
      };
    }
  }

  return {
    success: true,
    message: 'Local server is not a git repo. Please update the source code and rebuild manually.',
  };
}

export function getLocalInstallPath(strategy: LocalInstallStrategy): string {
  return expandPath(strategy.path);
}
