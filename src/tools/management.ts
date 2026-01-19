import { z } from 'zod';
import { getServer } from '../lib/registry.js';
import { updateServer } from '../lib/installers/index.js';
import { isServerInConfig } from '../lib/claude-config.js';

export const updateServerSchema = z.object({
  name: z.string().describe('The name of the server to update'),
});

export async function updateServerHandler(args: z.infer<typeof updateServerSchema>): Promise<string> {
  const server = await getServer(args.name);

  if (!server) {
    return `Server "${args.name}" not found in the registry.`;
  }

  const isInstalled = await isServerInConfig(args.name);
  if (!isInstalled) {
    return `Server "${args.name}" is not installed. Install it first using install_server.`;
  }

  const result = await updateServer(server);

  if (!result.success) {
    return `Failed to update "${args.name}": ${result.message}`;
  }

  return result.message;
}
