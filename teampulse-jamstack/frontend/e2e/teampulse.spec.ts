import { expect, test } from '@playwright/test';
import { API, apiLogin, loggedInPage, login, PASSWORD, uid } from './helpers';

test('1. login succeeds and shows the dashboard; wrong password is rejected', async ({ page }) => {
  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/login/); // protected route
  await page.getByLabel('Email').fill('alice@demo.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/tasks/); // returns to the originally requested page
  await expect(page.getByTestId('user-name')).toHaveText('Alice');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe('{}');
});

test('2-4. Alice creates a task for Bob; Bob is notified live and the click opens the task', async ({ browser }) => {
  const title = `Task ${uid()}`;
  const alice = await loggedInPage(browser, 'alice');
  const bob = await loggedInPage(browser, 'bob');
  await bob.page.goto('/dashboard');
  await expect(bob.page.getByTestId('ws-status')).toContainText('Live');

  await alice.page.getByRole('link', { name: 'Tasks', exact: true }).click();
  await alice.page.getByRole('button', { name: 'New task' }).click();
  await alice.page.getByLabel('Title').fill(title);
  await alice.page.locator('form').getByLabel('Assignee').selectOption({ label: 'Bob' });
  await alice.page.getByRole('button', { name: 'Create task' }).click();
  await expect(alice.page.getByText(title)).toBeVisible();

  await expect(bob.page.getByTestId('unread-count')).toBeVisible();
  await bob.page.getByRole('button', { name: /Notifications, \d+ unread/ }).click();
  await bob.page.getByRole('dialog', { name: 'Notifications' }).getByText(title).first().click();
  await expect(bob.page).toHaveURL(/\/tasks\/[a-f0-9]{24}/);
  await expect(bob.page.getByRole('heading', { name: title })).toBeVisible();
  await alice.context.close();
  await bob.context.close();
});

test('5. direct messages flow both ways between separate browser contexts', async ({ browser }) => {
  const text1 = `hi bob ${uid()}`;
  const text2 = `hi alice ${uid()}`;
  const alice = await loggedInPage(browser, 'alice');
  const bob = await loggedInPage(browser, 'bob');
  await alice.page.goto('/chat');
  await alice.page.getByRole('button', { name: 'Bob' }).click();
  await expect(alice.page).toHaveURL(/\/chat\/direct\//);
  const url = alice.page.url();
  await bob.page.goto(url.replace('http://localhost:5173', ''));
  await expect(bob.page.getByTestId('ws-status')).toContainText('Live');

  await alice.page.getByLabel('Message', { exact: true }).fill(text1);
  await alice.page.getByRole('button', { name: 'Send' }).click();
  await expect(bob.page.getByText(text1)).toBeVisible();
  await bob.page.getByLabel('Message', { exact: true }).fill(text2);
  await bob.page.getByRole('button', { name: 'Send' }).click();
  await expect(alice.page.getByText(text2)).toBeVisible();
  await alice.context.close();
  await bob.context.close();
});

test('6. team chat reaches other members', async ({ browser }) => {
  const text = `team update ${uid()}`;
  const alice = await loggedInPage(browser, 'alice');
  const carol = await loggedInPage(browser, 'carol');
  await alice.page.goto('/chat');
  await alice.page.getByRole('link', { name: /Team chat/ }).click();
  await expect(alice.page).toHaveURL(/\/chat\/team\//);
  await carol.page.goto(alice.page.url().replace('http://localhost:5173', ''));
  await expect(carol.page.getByTestId('ws-status')).toContainText('Live');
  await alice.page.getByLabel('Message', { exact: true }).fill(text);
  await alice.page.getByRole('button', { name: 'Send' }).click();
  await expect(carol.page.getByText(text)).toBeVisible();
  await alice.context.close();
  await carol.context.close();
});

test('7. task updates are broadcast to other viewers in real time', async ({ browser }) => {
  const title = `Live ${uid()}`;
  const alice = await loggedInPage(browser, 'alice');
  const bob = await loggedInPage(browser, 'bob');
  await alice.page.goto('/tasks');
  await alice.page.getByRole('button', { name: 'New task' }).click();
  await alice.page.getByLabel('Title').fill(title);
  await alice.page.locator('form').getByLabel('Assignee').selectOption({ label: 'Bob' });
  await alice.page.getByRole('button', { name: 'Create task' }).click();
  await expect(alice.page.getByText(title)).toBeVisible();

  await bob.page.goto('/tasks');
  await bob.page.getByRole('link', { name: title }).click();
  await expect(bob.page.getByRole('heading', { name: title })).toBeVisible();
  await expect(bob.page.getByTestId('ws-status')).toContainText('Live'); // socket re-authenticated after the reload

  await alice.page.getByRole('link', { name: title }).click();
  await expect(alice.page.getByRole('heading', { name: title })).toBeVisible();
  const aliceStatus = alice.page.getByLabel('Status');
  const patched = alice.page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().endsWith('/status'));
  await aliceStatus.selectOption('Done');
  expect((await patched).ok()).toBe(true); // the change really reached the server
  await expect(aliceStatus).toHaveValue('Done');
  await expect(bob.page.getByLabel('Status')).toHaveValue('Done'); // pushed over the WebSocket
  await alice.context.close();
  await bob.context.close();
});

test('8. a page refresh keeps the session (refresh token in sessionStorage, access token in memory)', async ({ page }) => {
  await login(page, 'alice');
  expect(await page.evaluate(() => sessionStorage.getItem('teampulse.refreshToken'))).toBeTruthy();
  await page.reload();
  await expect(page.getByTestId('user-name')).toHaveText('Alice');
  await expect(page.getByTestId('ws-status')).toContainText('Live');
  await expect(page).toHaveURL(/\/dashboard/);
});

test('9. users cannot open conversations they do not belong to', async ({ page, request }) => {
  const bob = await apiLogin(request, 'bob');
  const carol = await apiLogin(request, 'carol');
  const created = await request.post(`${API}/api/conversations/direct`, {
    headers: { Authorization: `Bearer ${bob.accessToken}` },
    data: { userId: carol.user.id },
  });
  const { conversation } = (await created.json()) as { conversation: { id: string } };

  const alice = await apiLogin(request, 'alice');
  const direct = await request.get(`${API}/api/conversations/${conversation.id}/messages`, {
    headers: { Authorization: `Bearer ${alice.accessToken}` },
  });
  expect(direct.status()).toBe(403);

  await login(page, 'alice');
  await page.goto(`/chat/direct/${conversation.id}`);
  await expect(page.getByRole('alert')).toBeVisible();
});

test('10. WebSocket echo demo works over an authenticated connection', async ({ page }) => {
  await login(page, 'alice');
  await page.getByRole('link', { name: 'WebSocket demo' }).click();
  await expect(page.getByTestId('demo-status')).toHaveText('connected');
  await expect(page.getByTestId('demo-auth')).toHaveText('yes');
  const msg = `echo ${uid()}`;
  await page.getByLabel('Echo message').fill(msg);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByTestId('echo-response')).toHaveText(msg);
});

test('11. an expired access token is refreshed and the WebSocket reconnects (10s access tokens)', async ({ page }) => {
  await login(page, 'alice');
  await page.getByRole('link', { name: 'WebSocket demo' }).click();
  await expect(page.getByTestId('demo-status')).toHaveText('connected');
  // The server closes the socket at token expiry (1008); the client refreshes and reconnects.
  await expect(page.getByTestId('demo-reconnects')).not.toHaveText('0', { timeout: 25_000 });
  await expect(page.getByTestId('demo-status')).toHaveText('connected');
  const msg = `after-expiry ${uid()}`;
  await page.getByLabel('Echo message').fill(msg);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByTestId('echo-response')).toHaveText(msg);

  // REST also works with a freshly rotated token after the old one has expired.
  await page.waitForTimeout(11_000);
  await page.getByRole('link', { name: 'Tasks', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('12. logout revokes the refresh session on the server', async ({ page, request }) => {
  await login(page, 'bob');
  const refreshToken = await page.evaluate(() => sessionStorage.getItem('teampulse.refreshToken'));
  expect(refreshToken).toBeTruthy();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(await page.evaluate(() => sessionStorage.getItem('teampulse.refreshToken'))).toBeNull();
  const res = await request.post(`${API}/api/auth/refresh`, { data: { refreshToken } });
  expect(res.status()).toBe(401);
  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/login/);
});
