import { chromium, type Browser, type LaunchOptions } from 'playwright-core';

export const NO_BROWSER_MESSAGE =
  'No browser found. Install Chrome/Edge or run: npx playwright-core install chromium';

export class NoBrowserError extends Error {
  constructor(message: string = NO_BROWSER_MESSAGE) {
    super(message);
    this.name = 'NoBrowserError';
  }
}

export async function launchBrowser(): Promise<Browser> {
  const explicitPath = process.env.RECTLINT_CHROME_PATH?.trim();

  if (explicitPath) {
    try {
      return await chromium.launch({
        headless: true,
        executablePath: explicitPath,
      });
    } catch {
      throw new NoBrowserError(NO_BROWSER_MESSAGE);
    }
  }

  const attempts: LaunchOptions[] = [
    { headless: true, channel: 'chrome' },
    { headless: true, channel: 'msedge' },
    { headless: true },
  ];

  for (const options of attempts) {
    try {
      return await chromium.launch(options);
    } catch {
      // Try next browser candidate.
    }
  }

  throw new NoBrowserError(NO_BROWSER_MESSAGE);
}
