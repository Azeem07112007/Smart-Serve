import ApiResponse from '../utils/ApiResponse.js';
import * as serviceService from '../services/service.service.js';

export async function getServices(req, res, next) {
  try {
    const { search, category, includeUnavailable } = req.query;
    const isAdmin = req.user?.role === 'admin';
    const services = await serviceService.listServices({
      search,
      category,
      includeUnavailable: isAdmin && includeUnavailable === 'true',
    });

    res.status(200).json(new ApiResponse(200, { services }, 'Services fetched successfully'));
  } catch (err) {
    next(err);
  }
}

export async function getService(req, res, next) {
  try {
    const service = await serviceService.getServiceById(req.params.id);
    res.status(200).json(new ApiResponse(200, { service }, 'Service fetched successfully'));
  } catch (err) {
    next(err);
  }
}

export async function createService(req, res, next) {
  try {
    const service = await serviceService.createService(req.body);
    res.status(201).json(new ApiResponse(201, { service }, 'Service created successfully'));
  } catch (err) {
    next(err);
  }
}

export async function updateService(req, res, next) {
  try {
    const service = await serviceService.updateService(req.params.id, req.body);
    res.status(200).json(new ApiResponse(200, { service }, 'Service updated successfully'));
  } catch (err) {
    next(err);
  }
}

export async function deleteService(req, res, next) {
  try {
    const result = await serviceService.deleteOrDeactivateService(req.params.id);
    res.status(200).json(new ApiResponse(200, result, result.message));
  } catch (err) {
    next(err);
  }
}

export async function reindexServices(_req, res, next) {
  try {
    const result = await serviceService.reindexAllServicesToPinecone();
    res
      .status(200)
      .json(new ApiResponse(200, result, 'All active services indexed into Pinecone.'));
  } catch (err) {
    next(err);
  }
}
