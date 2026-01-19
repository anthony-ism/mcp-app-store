import type { RemoteInstallStrategy, ClaudeServerConfig } from '../types.js';

export function buildRemoteConfig(strategy: RemoteInstallStrategy, env?: string[]): ClaudeServerConfig {
  const config: ClaudeServerConfig = {
    url: strategy.url,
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

export async function installRemote(
  strategy: RemoteInstallStrategy
): Promise<{ success: boolean; message: string }> {
  // Remote servers don't need installation
  // We just validate the URL format
  try {
    new URL(strategy.url);
    return {
      success: true,
      message: `Remote server configured at ${strategy.url}`,
    };
  } catch {
    return {
      success: false,
      message: `Invalid URL: ${strategy.url}`,
    };
  }
}

export async function updateRemote(
  _strategy: RemoteInstallStrategy
): Promise<{ success: boolean; message: string }> {
  return {
    success: true,
    message: 'Remote servers are managed externally. No update needed.',
  };
}
