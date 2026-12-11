import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Service from '../src/models/Service.js';

export async function createCustomerAndToken(overrides = {}) {
  const payload = {
    name: overrides.name || 'Test Customer',
    email: overrides.email || `customer-${Date.now()}-${Math.random()}@example.com`,
    password: overrides.password || 'Password123!',
    phone: overrides.phone || '555-0100',
  };

  const res = await request(app).post('/api/v1/auth/register').send(payload);
  return {
    user: res.body.data.user,
    token: res.body.data.token,
  };
}

export async function createAdminAndToken(overrides = {}) {
  const email = overrides.email || `admin-${Date.now()}-${Math.random()}@example.com`;
  const password = overrides.password || 'AdminPass123!';

  await User.create({
    name: overrides.name || 'Test Admin',
    email,
    password,
    role: 'admin',
  });

  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return {
    user: res.body.data.user,
    token: res.body.data.token,
  };
}

export async function createSampleService(overrides = {}) {
  return Service.create({
    name: overrides.name || 'AC Repair',
    description: overrides.description || 'Complete air conditioner diagnostics and cooling repair.',
    category: overrides.category || 'Home Appliance Repair',
    price: overrides.price ?? 85,
    durationMinutes: overrides.durationMinutes ?? 60,
    isAvailable: overrides.isAvailable ?? true,
    availableDays: overrides.availableDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    timeSlots: overrides.timeSlots || ['09:00', '11:00', '14:00', '16:00'],
  });
}

export function getFutureDateString(daysAhead = 3) {
  const dt = new Date();
  dt.setUTCDate(dt.getUTCDate() + daysAhead);
  return dt.toISOString().slice(0, 10);
}
