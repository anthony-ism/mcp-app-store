import { spawn } from 'child_process';
import { existsSync } from 'fs';
import { homedir, platform } from 'os';
import { join } from 'path';
import type { AuthResult } from '../types.js';

const ADC_PATH = join(homedir(), '.config', 'gcloud', 'application_default_credentials.json');

export function hasGoogleADC(): boolean {
  return existsSync(ADC_PATH);
}

export async function hasGcloudCLI(): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn('gcloud', ['--version'], {
      stdio: 'ignore',
      shell: true,
    });

    proc.on('error', () => resolve(false));
    proc.on('close', (code) => resolve(code === 0));
  });
}

export function getGcloudInstallUrl(): string {
  const os = platform();
  const baseUrl = 'https://cloud.google.com/sdk/docs/install';

  switch (os) {
    case 'darwin':
      return `${baseUrl}#mac`;
    case 'win32':
      return `${baseUrl}#windows`;
    default:
      return `${baseUrl}#linux`;
  }
}

export async function runGcloudAuth(): Promise<AuthResult> {
  const hasGcloud = await hasGcloudCLI();

  if (!hasGcloud) {
    return {
      success: false,
      message: `gcloud CLI is not installed. Please install it from: ${getGcloudInstallUrl()}`,
    };
  }

  return new Promise((resolve) => {
    const proc = spawn('gcloud', ['auth', 'application-default', 'login'], {
      stdio: 'inherit',
      shell: true,
    });

    proc.on('error', (error) => {
      resolve({
        success: false,
        message: `Failed to run gcloud auth: ${error.message}`,
      });
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve({
          success: true,
          message: 'Google authentication successful! Credentials saved.',
        });
      } else {
        resolve({
          success: false,
          message: `gcloud auth failed with exit code ${code}. Please try again.`,
        });
      }
    });
  });
}

export function getGoogleAuthStatus(): {
  adcExists: boolean;
  adcPath: string;
} {
  return {
    adcExists: hasGoogleADC(),
    adcPath: ADC_PATH,
  };
}
