import "server-only";

import type { Browser } from "playwright-core";

/**
 * 서버에서 메뉴판 화면을 찍을 크롬 (2026-12-07). Vercel 에서는 @sparticuz/chromium 을,
 * 로컬에서는 Playwright 가 설치한 Chromium 을 쓴다.
 */
export async function launchHeadlessBrowser(): Promise<Browser> {
  const { chromium } = await import("playwright-core");
  if (process.env.VERCEL) {
    const serverless = (await import("@sparticuz/chromium")).default;
    return chromium.launch({ executablePath: await serverless.executablePath(), args: serverless.args, headless: true });
  }
  return chromium.launch({ headless: true });
}
