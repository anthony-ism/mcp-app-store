import type { ServerDefinition, AuthResult } from '../types.js';
import { hasGoogleADC, runGcloudAuth, getGoogleAuthStatus, hasGcloudCLI, getGcloudInstallUrl } from './google.js';

export async function checkAuthRequirements(server: ServerDefinition): Promise<boolean> {
  if (!server.auth) {
    return true;
  }

  switch (server.auth.provider) {
    case 'google':
      return hasGoogleADC();
    case 'github':
    case 'openai':
      // TODO: Implement other providers
      return true;
    default:
      return true;
  }
}

export async function setupAuth(server: ServerDefinition): Promise<AuthResult> {
  if (!server.auth) {
    return { success: true, message: 'No authentication required.' };
  }

  switch (server.auth.provider) {
    case 'google':
      return runGcloudAuth();
    case 'github':
    case 'openai':
      // TODO: Implement other providers
      return { success: false, message: `${server.auth.provider} authentication not yet implemented.` };
    default:
      return { success: false, message: `Unknown auth provider: ${server.auth.provider}` };
  }
}

export async function getAuthStatus(provider: 'google' | 'github' | 'openai'): Promise<{
  configured: boolean;
  details: Record<string, unknown>;
}> {
  switch (provider) {
    case 'google': {
      const status = getGoogleAuthStatus();
      const gcloudInstalled = await hasGcloudCLI();
      return {
        configured: status.adcExists,
        details: {
          adcExists: status.adcExists,
          adcPath: status.adcPath,
          gcloudInstalled,
          installUrl: gcloudInstalled ? undefined : getGcloudInstallUrl(),
        },
      };
    }
    case 'github':
    case 'openai':
      // TODO: Implement other providers
      return {
        configured: false,
        details: { message: `${provider} status check not yet implemented.` },
      };
    default:
      return {
        configured: false,
        details: { message: `Unknown provider: ${provider}` },
      };
  }
}

export { hasGoogleADC, runGcloudAuth, getGoogleAuthStatus, hasGcloudCLI, getGcloudInstallUrl } from './google.js';
