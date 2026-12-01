const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../app');

describe('Handaan Hub HTTP & Security Contract Tests', () => {
  it('serves the public landing page on GET /', async () => {
    const res = await request(app).get('/');
    assert.equal(res.statusCode, 200);
    assert.match(res.text, /Handaan Hub/);
  });

  it('serves the marketplace and auth pages with 200 OK', async () => {
    for (const route of ['/marketplace', '/login', '/register', '/host/dashboard', '/lender/dashboard', '/admin/dashboard']) {
      const res = await request(app).get(route);
      assert.equal(res.statusCode, 200, `Expected 200 for ${route}`);
    }
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.success, false);
  });

  it('enforces authentication (401) on protected endpoints', async () => {
    const endpoints = [
      ['get', '/api/users/profile'],
      ['get', '/api/bookings'],
      ['post', '/api/bookings'],
      ['get', '/api/payments'],
      ['get', '/api/admin/stats'],
    ];
    for (const [method, url] of endpoints) {
      const res = await request(app)[method](url);
      assert.equal(res.statusCode, 401, `Expected 401 for ${method.toUpperCase()} ${url}`);
      assert.equal(res.body.success, false);
    }
  });

  it('blocks public admin registration with 403 Forbidden', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Fake Admin',
      email: 'fakeadmin@handaanhub.ph',
      password: 'Password123!',
      role: 'admin',
      barangay: 'Brgy. Poblacion',
    });
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.success, false);
  });

  it('validates missing login credentials with 400 Bad Request', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: '',
      password: '',
    });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });
});
