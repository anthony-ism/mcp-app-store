import { readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import type { Registry, ServerDefinition } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function getRegistryPath(): string {
  // Navigate from src/lib to project root
  return join(__dirname, '..', '..', 'servers.json');
}

export async function readRegistry(): Promise<Registry> {
  const registryPath = getRegistryPath();

  if (!existsSync(registryPath)) {
    return { version: '1.0', servers: [] };
  }

  const content = await readFile(registryPath, 'utf-8');
  return JSON.parse(content) as Registry;
}

export async function writeRegistry(registry: Registry): Promise<void> {
  const registryPath = getRegistryPath();
  const content = JSON.stringify(registry, null, 2);
  await writeFile(registryPath, content, 'utf-8');
}

export async function getServer(name: string): Promise<ServerDefinition | null> {
  const registry = await readRegistry();
  return registry.servers.find(s => s.name === name) || null;
}

export async function listServers(): Promise<ServerDefinition[]> {
  const registry = await readRegistry();
  return registry.servers;
}

export async function searchServers(query?: string, tags?: string[]): Promise<ServerDefinition[]> {
  const registry = await readRegistry();
  let results = registry.servers;

  if (query) {
    const lowerQuery = query.toLowerCase();
    results = results.filter(
      s =>
        s.name.toLowerCase().includes(lowerQuery) ||
        s.description.toLowerCase().includes(lowerQuery)
    );
  }

  if (tags && tags.length > 0) {
    const lowerTags = tags.map(t => t.toLowerCase());
    results = results.filter(
      s => s.tags && s.tags.some(t => lowerTags.includes(t.toLowerCase()))
    );
  }

  return results;
}

export async function addServer(server: ServerDefinition): Promise<void> {
  const registry = await readRegistry();
  const existingIndex = registry.servers.findIndex(s => s.name === server.name);

  if (existingIndex >= 0) {
    registry.servers[existingIndex] = server;
  } else {
    registry.servers.push(server);
  }

  await writeRegistry(registry);
}

export async function removeServer(name: string): Promise<boolean> {
  const registry = await readRegistry();
  const initialLength = registry.servers.length;
  registry.servers = registry.servers.filter(s => s.name !== name);

  if (registry.servers.length === initialLength) {
    return false;
  }

  await writeRegistry(registry);
  return true;
}

export async function serverExists(name: string): Promise<boolean> {
  const server = await getServer(name);
  return server !== null;
}
