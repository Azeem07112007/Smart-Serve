import Service from '../models/Service.js';
import Booking, { ACTIVE_BOOKING_STATUSES } from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';
import { buildServiceEmbeddingText, generateEmbedding } from './ai.service.js';

export async function listServices({ search, category, includeUnavailable = false } = {}) {
  const filter = {};

  if (!includeUnavailable) {
    filter.isAvailable = true;
  }

  if (category && category !== 'all') {
    filter.category = { $regex: new RegExp(`^${escapeRegex(category)}$`, 'i') };
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  return Service.find(filter).sort({ createdAt: -1 });
}

export async function getServiceById(id) {
  const service = await Service.findById(id);
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }
  return service;
}

export async function createService(data) {
  const embedding =
    env.nodeEnv !== 'test' ? await generateEmbedding(buildServiceEmbeddingText(data)) : null;

  return Service.create({
    ...data,
    ...(embedding ? { embedding } : {}),
  });
}

export async function updateService(id, updates) {
  const service = await Service.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  if (
    env.nodeEnv !== 'test' &&
    (updates.name !== undefined || updates.description !== undefined || updates.category !== undefined)
  ) {
    const embedding = await generateEmbedding(buildServiceEmbeddingText(service));
    if (embedding) {
      service.embedding = embedding;
      await service.save();
    }
  }

  return service;
}

export async function deleteOrDeactivateService(id) {
  const service = await Service.findById(id);
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  const activeBookings = await Booking.countDocuments({
    service: id,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  });

  if (activeBookings > 0) {
    service.isAvailable = false;
    await service.save();
    return {
      service,
      action: 'deactivated',
      message: 'Service has active bookings, so it was deactivated instead of deleted.',
    };
  }

  await Service.findByIdAndDelete(id);
  return {
    service,
    action: 'deleted',
    message: 'Service deleted successfully.',
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
