import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { RefreshTokenSession } from '../src/models/RefreshTokenSession.js';
import { REFRESH_AUDIENCE, ISSUER } from '../src/services/tokenService.js';
import { sha256 } from '../src/utils/hash.js';
import { accessTokenWithTtl, app, bearer, DEMO_PASSWORD, loginAs, seed } from './helpers.js';

beforeEach(async () => {
  await seed();
});

describe('login', () => {
  it('returns user and both tokens', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'Alice@demo.com', password: DEMO_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@demo.com' });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.accessToken).toBe('string');
    expect(typeof res.body.refreshToken).toBe('string');
    const claims = jwt.decode(res.body.accessToken) as Record<string, unknown>;
    expect(claims).toMatchObject({ iss: 'teampulse-api', aud: 'teampulse:access' });
    expect(claims['jti']).toBeTruthy();
    expect((claims['exp'] as number) - (claims['iat'] as number)).toBe(900);
  });

  it('gives the same generic failure for wrong password and unknown email', async () => {
    const a = await request(app).post('/api/auth/login').send({ email: 'alice@demo.com', password: 'wrong-password' });
    const b = await request(app).post('/api/auth/login').send({ email: 'nobody@demo.com', password: 'wrong-password' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });

  it('validates the body, including operator injection attempts', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: 'x' });
    expect(bad.status).toBe(400);
    const inj = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
    expect(inj.status).toBe(400);
  });

  it('stores only a hash of the refresh token', async () => {
    const s = await loginAs('alice');
    const raw = await RefreshTokenSession.find({}).lean();
    expect(JSON.stringify(raw)).not.toContain(s.refreshToken);
    expect(raw[0]?.tokenHash).toBe(sha256(s.refreshToken));
  });

  it('rate limits repeated login attempts', async () => {
    const limited = createApp({ loginMax: 3 });
    let last = 0;
    for (let i = 0; i < 5; i++) {
      last = (await request(limited).post('/api/auth/login').send({ email: 'alice@demo.com', password: 'bad' })).status;
    }
    expect(last).toBe(429);
  });
});

describe('access tokens', () => {
  it('allows /me with a valid token', async () => {
    const s = await loginAs('alice');
    const res = await request(app).get('/api/auth/me').set(bearer(s));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('alice@demo.com');
  });

  it('rejects missing, garbage, expired and wrong-purpose tokens', async () => {
    const s = await loginAs('alice');
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer nope')).status).toBe(401);

    const expired = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${accessTokenWithTtl(s.id, -10)}`);
    expect(expired.status).toBe(401);
    expect(expired.body.error.code).toBe('TOKEN_EXPIRED');

    // A refresh token must never work as an access token.
    const asAccess = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${s.refreshToken}`);
    expect(asAccess.status).toBe(401);
    expect(asAccess.body.error.code).toBe('INVALID_TOKEN');

    const none = jwt.sign({ typ: 'access' }, 'x', { algorithm: 'HS256', subject: s.id, issuer: ISSUER, audience: 'teampulse:access' });
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${none}`)).status).toBe(401);
  });
});

describe('refresh tokens', () => {
  it('rotates the refresh token and revokes the previous one', async () => {
    const s = await loginAs('alice');
    const res = await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.refreshToken).not.toBe(s.refreshToken);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${res.body.accessToken}`);
    expect(me.status).toBe(200);

    const old = await RefreshTokenSession.findOne({ tokenHash: sha256(s.refreshToken) });
    expect(old?.revokedAt).toBeTruthy();
    expect(old?.replacedBy).toBeTruthy();
    expect(await RefreshTokenSession.countDocuments({})).toBe(2);
  });

  it('detects reuse of a rotated token and revokes the whole session', async () => {
    const s = await loginAs('alice');
    const first = await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken });
    const reuse = await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken });
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.code).toBe('REFRESH_TOKEN_REUSED');
    // The legitimately rotated token is now dead too.
    const after = await request(app).post('/api/auth/refresh').send({ refreshToken: first.body.refreshToken });
    expect(after.status).toBe(401);
    expect(await RefreshTokenSession.countDocuments({ revokedAt: null })).toBe(0);
  });

  it('rejects invalid, wrong-audience and unknown tokens', async () => {
    const s = await loginAs('alice');
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: 'garbage' })).status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: s.accessToken })).status).toBe(401);
    // Correctly signed but never stored in MongoDB.
    const forged = jwt.sign({ typ: 'refresh', sid: 'x' }, process.env['JWT_REFRESH_SECRET'] as string, {
      subject: s.id, issuer: ISSUER, audience: REFRESH_AUDIENCE, jwtid: 'forged', expiresIn: 60,
    });
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: forged })).status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').send({})).status).toBe(400);
  });

  it('rejects an expired refresh token', async () => {
    const s = await loginAs('alice');
    const expired = jwt.sign({ typ: 'refresh', sid: 'x' }, process.env['JWT_REFRESH_SECRET'] as string, {
      subject: s.id, issuer: ISSUER, audience: REFRESH_AUDIENCE, jwtid: 'old', expiresIn: -5,
    });
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken: expired })).status).toBe(401);
  });

  it('allows only one of two concurrent refreshes with the same token', async () => {
    const s = await loginAs('alice');
    const results = await Promise.all([
      request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken }),
      request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
  });

  it('rate limits refresh', async () => {
    const limited = createApp({ refreshMax: 2 });
    const codes: number[] = [];
    for (let i = 0; i < 4; i++) codes.push((await request(limited).post('/api/auth/refresh').send({ refreshToken: 'x' })).status);
    expect(codes[3]).toBe(429);
  });
});

describe('logout', () => {
  it('revokes the session so the refresh token no longer works', async () => {
    const s = await loginAs('alice');
    const out = await request(app).post('/api/auth/logout').send({ refreshToken: s.refreshToken });
    expect(out.status).toBe(204);
    const res = await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('REFRESH_TOKEN_REVOKED');
  });

  it('works without an access token and revokes the rotated chain', async () => {
    const s = await loginAs('alice');
    const rotated = await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken });
    await request(app).post('/api/auth/logout').send({ refreshToken: rotated.body.refreshToken }).expect(204);
    expect(await RefreshTokenSession.countDocuments({ revokedAt: null })).toBe(0);
  });

  it('is idempotent for unknown tokens', async () => {
    await request(app).post('/api/auth/logout').send({ refreshToken: 'whatever' }).expect(204);
  });
});

describe('http security', () => {
  it('allows only the configured origin and answers preflight', async () => {
    const ok = await request(app)
      .options('/api/tasks')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    expect(ok.status).toBe(204);
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(ok.headers['access-control-allow-credentials']).toBeUndefined();
    const other = await request(app).get('/health').set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(other.headers['access-control-allow-origin']).not.toBe('https://evil.example');
  });

  it('exposes a health endpoint without secrets', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'up' });
  });
});
