import type { UvxInstallStrategy, ClaudeServerConfig } from '../types.js';

export function buildUvxConfig(strategy: UvxInstallStrategy, env?: string[]): ClaudeServerConfig {
  const config: ClaudeServerConfig = {
    command: 'uvx',
    args: [strategy.package],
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

export async function installUvx(_strategy: UvxInstallStrategy): Promise<{ success: boolean; message: string }> {
  // uvx packages are installed on-demand
  return {
    success: true,
    message: 'UVX package will be installed on first run',
  };
}

export async function updateUvx(_strategy: UvxInstallStrategy): Promise<{ success: boolean; message: string }> {
  // uvx always gets the latest version
  return {
    success: true,
    message: 'UVX package will update to latest version on next run',
  };
}
