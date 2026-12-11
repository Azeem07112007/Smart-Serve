import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { createCustomerAndToken } from './helpers.js';

describe('Auth & User API', () => {
  it('registers a new customer and does not expose password hash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Smith',
      email: 'alice@example.com',
      password: 'Password123!',
      phone: '555-1234',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('prevents duplicate email registration', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Alice',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Two',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const badRes = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword',
    });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@example.com',
      password: 'Password123!',
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.data.token).toBeTruthy();
    expect(goodRes.body.data.user.password).toBeUndefined();
  });

  it('requires authentication for /auth/me and allows profile update', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const { token } = await createCustomerAndToken();

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);

    const patchRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', phone: '555-9999' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.user.name).toBe('Updated Name');
    expect(patchRes.body.data.user.phone).toBe('555-9999');
  });
});
