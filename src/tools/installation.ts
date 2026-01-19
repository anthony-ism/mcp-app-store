import { z } from 'zod';
import { getServer } from '../lib/registry.js';
import { installServer, uninstallServer } from '../lib/installers/index.js';
import { checkAuthRequirements, setupAuth } from '../lib/auth/index.js';

export const installServerSchema = z.object({
  name: z.string().describe('The name of the server to install'),
});

export const uninstallServerSchema = z.object({
  name: z.string().describe('The name of the server to uninstall'),
  removeFiles: z.boolean().optional().default(false).describe('Whether to remove downloaded files (for git installs)'),
});

export const reinstallServerSchema = z.object({
  name: z.string().describe('The name of the server to reinstall'),
  removeFiles: z.boolean().optional().default(false).describe('Whether to remove downloaded files before reinstalling (for git installs)'),
});

export async function installServerHandler(args: z.infer<typeof installServerSchema>): Promise<string> {
  const server = await getServer(args.name);

  if (!server) {
    return `Server "${args.name}" not found in the registry. Use list_servers to see available servers.`;
  }

  // Check auth requirements first
  if (server.auth) {
    const authSatisfied = await checkAuthRequirements(server);
    if (!authSatisfied) {
      const providerName = server.auth.provider.charAt(0).toUpperCase() + server.auth.provider.slice(1);
      const messages: string[] = [
        `This server requires ${providerName} authentication.`,
        `Running authentication setup...`,
      ];

      const authResult = await setupAuth(server);

      if (!authResult.success) {
        return `Cannot install "${args.name}": ${authResult.message}`;
      }

      messages.push(authResult.message);
      messages.push('');
      messages.push(`Proceeding with installation...`);
    }
  }

  // Check for required environment variables
  if (server.env && server.env.length > 0) {
    const missingEnv = server.env.filter(key => !process.env[key]);
    if (missingEnv.length > 0) {
      return `Cannot install "${args.name}": Missing required environment variables: ${missingEnv.join(', ')}. Please set these variables and try again.`;
    }
  }

  const result = await installServer(server);

  if (!result.success) {
    return `Failed to install "${args.name}": ${result.message}`;
  }

  return result.message;
}

export async function uninstallServerHandler(args: z.infer<typeof uninstallServerSchema>): Promise<string> {
  const server = await getServer(args.name);

  if (!server) {
    return `Server "${args.name}" not found in the registry.`;
  }

  const result = await uninstallServer(server, args.removeFiles);

  if (!result.success) {
    return `Failed to uninstall "${args.name}": ${result.message}`;
  }

  return result.message;
}

export async function reinstallServerHandler(args: z.infer<typeof reinstallServerSchema>): Promise<string> {
  const server = await getServer(args.name);

  if (!server) {
    return `Server "${args.name}" not found in the registry. Use list_servers to see available servers.`;
  }

  const messages: string[] = [];

  // Step 1: Uninstall
  const uninstallResult = await uninstallServer(server, args.removeFiles);
  if (uninstallResult.configUpdated || uninstallResult.filesRemoved) {
    messages.push(`Uninstalled "${args.name}"`);
  }

  // Step 2: Check auth requirements
  if (server.auth) {
    const authSatisfied = await checkAuthRequirements(server);
    if (!authSatisfied) {
      const providerName = server.auth.provider.charAt(0).toUpperCase() + server.auth.provider.slice(1);
      messages.push(`This server requires ${providerName} authentication.`);
      messages.push(`Running authentication setup...`);

      const authResult = await setupAuth(server);

      if (!authResult.success) {
        return `Cannot reinstall "${args.name}": ${authResult.message}`;
      }

      messages.push(authResult.message);
    }
  }

  // Step 3: Check for required environment variables
  if (server.env && server.env.length > 0) {
    const missingEnv = server.env.filter(key => !process.env[key]);
    if (missingEnv.length > 0) {
      return `Cannot reinstall "${args.name}": Missing required environment variables: ${missingEnv.join(', ')}. Please set these variables and try again.`;
    }
  }

  // Step 4: Install
  const installResult = await installServer(server);

  if (!installResult.success) {
    return `Failed to reinstall "${args.name}": ${installResult.message}`;
  }

  messages.push(installResult.message);

  return messages.join('\n');
}
