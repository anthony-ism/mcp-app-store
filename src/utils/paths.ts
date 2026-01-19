import { homedir, platform } from 'os';
import { join } from 'path';

export function getClaudeConfigPath(): string {
  const home = homedir();
  const os = platform();

  switch (os) {
    case 'darwin':
      return join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
    case 'win32':
      return join(process.env.APPDATA || join(home, 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json');
    case 'linux':
      return join(home, '.config', 'Claude', 'claude_desktop_config.json');
    default:
      throw new Error(`Unsupported platform: ${os}`);
  }
}

export function getMcpServersDir(): string {
  const home = homedir();
  return join(home, '.mcp', 'servers');
}

export function getServerInstallPath(serverName: string): string {
  return join(getMcpServersDir(), serverName);
}

export function expandPath(path: string): string {
  if (path.startsWith('~')) {
    return join(homedir(), path.slice(1));
  }
  return path;
}
