import { expect, type APIRequestContext, type Browser, type BrowserContext, type Page } from '@playwright/test';

export const API = 'http://localhost:3000';
export const PASSWORD = 'Password123!';
export const uid = () => Math.random().toString(36).slice(2, 8);

export async function login(page: Page, who: 'alice' | 'bob' | 'carol') {
  await page.goto('/login');
  await page.getByLabel('Email').fill(`${who}@demo.com`);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByTestId('ws-status')).toContainText('Live');
}

export async function loggedInPage(browser: Browser, who: 'alice' | 'bob' | 'carol'): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await login(page, who);
  return { context, page };
}

export async function apiLogin(request: APIRequestContext, who: string) {
  const res = await request.post(`${API}/api/auth/login`, { data: { email: `${who}@demo.com`, password: PASSWORD } });
  expect(res.ok()).toBeTruthy();
  return (await res.json()) as { user: { id: string }; accessToken: string; refreshToken: string };
}
