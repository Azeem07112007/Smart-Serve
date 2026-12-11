import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import {
  createAdminAndToken,
  createCustomerAndToken,
  createSampleService,
  getFutureDateString,
} from './helpers.js';

describe('Bookings & Admin API', () => {
  it('creates a booking and prevents duplicate booking for the same service & slot', async () => {
    const service = await createSampleService();
    const { token: c1Token } = await createCustomerAndToken({ email: 'c1@example.com' });
    const { token: c2Token } = await createCustomerAndToken({ email: 'c2@example.com' });
    const appointmentDate = getFutureDateString(3);

    const first = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${c1Token}`)
      .send({
        serviceId: service._id.toString(),
        appointmentDate,
        timeSlot: '09:00',
        notes: 'Front door bell is broken, please call.',
      });

    expect(first.status).toBe(201);
    expect(first.body.data.booking.status).toBe('Pending');

    const conflict = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${c2Token}`)
      .send({
        serviceId: service._id.toString(),
        appointmentDate,
        timeSlot: '09:00',
      });

    expect(conflict.status).toBe(409);
  });

  it('allows customer to cancel their own pending booking and prevents other customers from cancelling it', async () => {
    const service = await createSampleService();
    const { token: ownerToken } = await createCustomerAndToken({ email: 'owner@example.com' });
    const { token: otherToken } = await createCustomerAndToken({ email: 'other@example.com' });
    const appointmentDate = getFutureDateString(4);

    const created = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        serviceId: service._id.toString(),
        appointmentDate,
        timeSlot: '11:00',
      });

    const bookingId = created.body.data.booking._id;

    const forbiddenCancel = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({});
    expect(forbiddenCancel.status).toBe(403);

    const cancelRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ note: 'Schedule changed' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('Cancelled');
  });

  it('enforces admin booking status transitions and serves admin dashboard stats', async () => {
    const service = await createSampleService();
    const { token: customerToken } = await createCustomerAndToken();
    const { token: adminToken } = await createAdminAndToken();
    const appointmentDate = getFutureDateString(5);

    const created = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId: service._id.toString(),
        appointmentDate,
        timeSlot: '14:00',
      });

    const bookingId = created.body.data.booking._id;

    // Invalid jump: Pending -> Completed directly
    const invalidRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Completed' });
    expect(invalidRes.status).toBe(400);

    // Valid: Pending -> Confirmed -> In Progress -> Completed
    const confirmRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Confirmed' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.booking.status).toBe('Confirmed');

    const progressRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'In Progress' });
    expect(progressRes.status).toBe(200);

    const completeRes = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Completed' });
    expect(completeRes.status).toBe(200);

    // Admin dashboard check
    const dashRes = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.stats.totalBookings).toBe(1);
    expect(dashRes.body.data.stats.completedBookings).toBe(1);

    // Customer cannot access admin dashboard
    const custDash = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custDash.status).toBe(403);
  });
});
