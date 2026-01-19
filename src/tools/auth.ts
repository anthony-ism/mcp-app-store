import { z } from 'zod';
import { runGcloudAuth, getAuthStatus } from '../lib/auth/index.js';

export const setupGoogleAuthSchema = z.object({});

export const checkAuthStatusSchema = z.object({
  provider: z.enum(['google', 'github', 'openai']).optional().describe('Auth provider to check. If not specified, checks all providers.'),
});

export async function setupGoogleAuthHandler(): Promise<string> {
  const result = await runGcloudAuth();

  if (result.success) {
    return `✓ ${result.message}\n\nYou can now install servers that require Google authentication.`;
  }

  return `✗ ${result.message}`;
}

export async function checkAuthStatusHandler(args: z.infer<typeof checkAuthStatusSchema>): Promise<string> {
  const providers: Array<'google' | 'github' | 'openai'> = args.provider
    ? [args.provider]
    : ['google', 'github', 'openai'];

  const results: string[] = [];

  for (const provider of providers) {
    const status = await getAuthStatus(provider);
    const statusIcon = status.configured ? '✓' : '✗';
    const statusText = status.configured ? 'Configured' : 'Not configured';

    results.push(`${provider}: ${statusIcon} ${statusText}`);

    if (provider === 'google' && status.details) {
      const details = status.details as {
        adcExists: boolean;
        adcPath: string;
        gcloudInstalled: boolean;
        installUrl?: string;
      };

      if (details.adcExists) {
        results.push(`  ADC file: ${details.adcPath}`);
      } else {
        results.push(`  ADC file: Not found at ${details.adcPath}`);
        if (!details.gcloudInstalled) {
          results.push(`  gcloud CLI: Not installed`);
          results.push(`  Install from: ${details.installUrl}`);
        } else {
          results.push(`  gcloud CLI: Installed`);
          results.push(`  Run setup_google_auth to authenticate`);
        }
      }
    }
  }

  return results.join('\n');
}
