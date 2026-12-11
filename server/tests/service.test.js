import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { createAdminAndToken, createCustomerAndToken, createSampleService } from './helpers.js';

describe('Services API', () => {
  it('allows public users to browse, search, and filter available services', async () => {
    await createSampleService({ name: 'AC Repair', category: 'Home Appliance Repair' });
    await createSampleService({ name: 'Pipe Leak Fix', category: 'Plumbing' });
    await createSampleService({ name: 'Hidden Service', category: 'Plumbing', isAvailable: false });

    const allRes = await request(app).get('/api/v1/services');
    expect(allRes.status).toBe(200);
    expect(allRes.body.data.services).toHaveLength(2);

    const searchRes = await request(app).get('/api/v1/services?search=Pipe');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.services).toHaveLength(1);
    expect(searchRes.body.data.services[0].name).toBe('Pipe Leak Fix');

    const catRes = await request(app).get('/api/v1/services?category=Plumbing');
    expect(catRes.status).toBe(200);
    expect(catRes.body.data.services).toHaveLength(1);
  });

  it('blocks customers from creating or deleting services', async () => {
    const { token } = await createCustomerAndToken();
    const service = await createSampleService();

    const createRes = await request(app)
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Unauthorized Service',
        description: 'Should be rejected by role guard.',
        category: 'General',
        price: 50,
      });
    expect(createRes.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/v1/services/${service._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(403);
  });

  it('allows admin to create, update, and delete a service', async () => {
    const { token: adminToken } = await createAdminAndToken();

    const createRes = await request(app)
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Deep Home Cleaning',
        description: 'Thorough room-by-room deep cleaning service.',
        category: 'Cleaning',
        price: 120,
        durationMinutes: 120,
      });

    expect(createRes.status).toBe(201);
    const serviceId = createRes.body.data.service._id;

    const patchRes = await request(app)
      .patch(`/api/v1/services/${serviceId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 140 });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.service.price).toBe(140);

    const delRes = await request(app)
      .delete(`/api/v1/services/${serviceId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.action).toBe('deleted');
  });
});
