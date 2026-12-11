import Service from '../models/Service.js';
import Booking, { ACTIVE_BOOKING_STATUSES } from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';
import { generateEmbedding } from './ai.service.js';
import {
  upsertServiceToPinecone,
  deleteServiceFromPinecone,
} from './pinecone.service.js';

function isPineconeConfigured() {
  if (env.nodeEnv === 'test') return false;
  return Boolean(env.pineconeApiKey && env.pineconeIndex && env.geminiApiKey);
}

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
  const service = await Service.create(data);

  if (isPineconeConfigured() && service.isAvailable) {
    await upsertServiceToPinecone(service, { embedder: generateEmbedding });
  }

  return service;
}

export async function updateService(id, updates) {
  const service = await Service.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  if (isPineconeConfigured()) {
    if (service.isAvailable) {
      await upsertServiceToPinecone(service, { embedder: generateEmbedding });
    } else {
      await deleteServiceFromPinecone(service._id);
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
    if (isPineconeConfigured()) {
      await deleteServiceFromPinecone(service._id);
    }
    return {
      service,
      action: 'deactivated',
      message: 'Service has active bookings, so it was deactivated instead of deleted.',
    };
  }

  await Service.findByIdAndDelete(id);
  if (isPineconeConfigured()) {
    await deleteServiceFromPinecone(service._id);
  }
  return {
    service,
    action: 'deleted',
    message: 'Service deleted successfully.',
  };
}

export async function reindexAllServicesToPinecone() {
  const services = await Service.find({ isAvailable: true });
  let totalChunks = 0;

  for (const svc of services) {
    const res = await upsertServiceToPinecone(svc, { embedder: generateEmbedding });
    totalChunks += res.upserted;
  }

  return {
    servicesIndexed: services.length,
    chunksUpserted: totalChunks,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
