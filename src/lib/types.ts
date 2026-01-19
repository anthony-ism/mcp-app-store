export type InstallType = 'npm' | 'uvx' | 'git' | 'local' | 'remote';

export type AuthProvider = 'google' | 'github' | 'openai';

export interface AuthRequirement {
  provider: AuthProvider;
  scopes?: string[];
}

export interface AuthResult {
  success: boolean;
  message: string;
}

export interface NpmInstallStrategy {
  type: 'npm';
  package: string;
}

export interface UvxInstallStrategy {
  type: 'uvx';
  package: string;
}

export interface GitInstallStrategy {
  type: 'git';
  repository: string;
  branch?: string;
  buildCommand?: string;
  entrypoint: string;
}

export interface LocalInstallStrategy {
  type: 'local';
  path: string;
  entrypoint: string;
}

export interface RemoteInstallStrategy {
  type: 'remote';
  url: string;
  transport: 'sse' | 'http' | 'bridge';
}

export type InstallStrategy =
  | NpmInstallStrategy
  | UvxInstallStrategy
  | GitInstallStrategy
  | LocalInstallStrategy
  | RemoteInstallStrategy;

export interface ServerDefinition {
  name: string;
  description: string;
  version: string;
  install: InstallStrategy;
  auth?: AuthRequirement;
  env?: string[];
  tools?: string[];
  tags?: string[];
  homepage?: string;
  author?: string;
}

export interface Registry {
  version: string;
  servers: ServerDefinition[];
}

export interface ClaudeServerConfig {
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
}

export interface ClaudeConfig {
  mcpServers?: Record<string, ClaudeServerConfig>;
  [key: string]: unknown;
}

export interface InstallResult {
  success: boolean;
  message: string;
  serverName: string;
  configUpdated: boolean;
  needsRestart: boolean;
}

export interface UninstallResult {
  success: boolean;
  message: string;
  serverName: string;
  configUpdated: boolean;
  filesRemoved: boolean;
  needsRestart: boolean;
}

export interface ServerStatus {
  name: string;
  inRegistry: boolean;
  installed: boolean;
  inClaudeConfig: boolean;
  installPath?: string;
  pathExists?: boolean;
}
