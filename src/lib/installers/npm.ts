import type { NpmInstallStrategy, ClaudeServerConfig } from '../types.js';

export function buildNpmConfig(strategy: NpmInstallStrategy, env?: string[]): ClaudeServerConfig {
  const config: ClaudeServerConfig = {
    command: 'npx',
    args: ['-y', strategy.package],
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

export async function installNpm(_strategy: NpmInstallStrategy): Promise<{ success: boolean; message: string }> {
  // npm/npx packages don't need pre-installation
  // They are installed on-demand when Claude Desktop runs the command
  return {
    success: true,
    message: 'NPM package will be installed on first run via npx',
  };
}

export async function updateNpm(_strategy: NpmInstallStrategy): Promise<{ success: boolean; message: string }> {
  // npx -y always gets the latest version
  return {
    success: true,
    message: 'NPM package will update to latest version on next run',
  };
}
