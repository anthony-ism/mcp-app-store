import { readFile, writeFile, copyFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { dirname } from 'path';
import { getClaudeConfigPath } from '../utils/paths.js';
import type { ClaudeConfig, ClaudeServerConfig } from './types.js';

export async function readClaudeConfig(): Promise<ClaudeConfig> {
  const configPath = getClaudeConfigPath();

  if (!existsSync(configPath)) {
    return { mcpServers: {} };
  }

  const content = await readFile(configPath, 'utf-8');
  return JSON.parse(content) as ClaudeConfig;
}

export async function writeClaudeConfig(config: ClaudeConfig): Promise<void> {
  const configPath = getClaudeConfigPath();
  const configDir = dirname(configPath);

  if (!existsSync(configDir)) {
    await mkdir(configDir, { recursive: true });
  }

  const content = JSON.stringify(config, null, 2);
  await writeFile(configPath, content, 'utf-8');
}

export async function backupClaudeConfig(): Promise<string | null> {
  const configPath = getClaudeConfigPath();

  if (!existsSync(configPath)) {
    return null;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `${configPath}.backup.${timestamp}`;
  await copyFile(configPath, backupPath);
  return backupPath;
}

export async function addServerToConfig(
  name: string,
  config: ClaudeServerConfig
): Promise<void> {
  const claudeConfig = await readClaudeConfig();

  if (!claudeConfig.mcpServers) {
    claudeConfig.mcpServers = {};
  }

  claudeConfig.mcpServers[name] = config;
  await writeClaudeConfig(claudeConfig);
}

export async function removeServerFromConfig(name: string): Promise<boolean> {
  const claudeConfig = await readClaudeConfig();

  if (!claudeConfig.mcpServers || !claudeConfig.mcpServers[name]) {
    return false;
  }

  delete claudeConfig.mcpServers[name];
  await writeClaudeConfig(claudeConfig);
  return true;
}

export async function getServerFromConfig(name: string): Promise<ClaudeServerConfig | null> {
  const claudeConfig = await readClaudeConfig();
  return claudeConfig.mcpServers?.[name] || null;
}

export async function isServerInConfig(name: string): Promise<boolean> {
  const config = await getServerFromConfig(name);
  return config !== null;
}

export async function listServersInConfig(): Promise<string[]> {
  const claudeConfig = await readClaudeConfig();
  return Object.keys(claudeConfig.mcpServers || {});
}
