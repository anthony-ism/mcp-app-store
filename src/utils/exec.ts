import { exec as execCallback } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(execCallback);

export interface ExecResult {
  stdout: string;
  stderr: string;
}

export interface ExecOptions {
  cwd?: string;
  env?: Record<string, string>;
  timeout?: number;
}

export async function exec(command: string, options: ExecOptions = {}): Promise<ExecResult> {
  const { cwd, env, timeout = 300000 } = options;

  const result = await execPromise(command, {
    cwd,
    env: env ? { ...process.env, ...env } : process.env,
    timeout,
    maxBuffer: 10 * 1024 * 1024,
  });

  return {
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

export async function gitClone(repository: string, targetDir: string, branch?: string): Promise<ExecResult> {
  const branchArg = branch ? `-b ${branch}` : '';
  return exec(`git clone ${branchArg} ${repository} ${targetDir}`);
}

export async function gitPull(repoDir: string): Promise<ExecResult> {
  return exec('git pull', { cwd: repoDir });
}

export async function npmInstall(projectDir: string): Promise<ExecResult> {
  return exec('npm install', { cwd: projectDir });
}

export async function npmBuild(projectDir: string): Promise<ExecResult> {
  return exec('npm run build', { cwd: projectDir });
}

export async function runCommand(command: string, cwd?: string): Promise<ExecResult> {
  return exec(command, { cwd });
}
