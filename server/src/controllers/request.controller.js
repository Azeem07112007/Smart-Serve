import Request from '../models/Request.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import {
  analyzeCustomerRequest,
  saveRecommendationForRequest,
} from '../services/ai.service.js';

export async function createRequest(req, res, next) {
  try {
    const { description, autoClassify } = req.body;

    const requestDoc = await Request.create({
      customer: req.user._id,
      description,
    });

    let analysis = null;
    if (autoClassify !== false) {
      analysis = await analyzeCustomerRequest(description);
      const recommendation = await saveRecommendationForRequest(requestDoc._id, analysis);
      requestDoc.category = analysis.category;
      requestDoc.priority = analysis.priority;
      requestDoc.aiRecommendation = recommendation._id;
      if (analysis.aiAvailable) {
        requestDoc.status = 'classified';
      }
      await requestDoc.save();
    }

    const populated = await Request.findById(requestDoc._id).populate('aiRecommendation');

    res.status(201).json(
      new ApiResponse(
        201,
        {
          request: populated,
          analysis,
        },
        'Service request submitted successfully'
      )
    );
  } catch (err) {
    next(err);
  }
}

export async function getMyRequests(req, res, next) {
  try {
    const requests = await Request.find({ customer: req.user._id })
      .populate('aiRecommendation')
      .sort({ createdAt: -1 });

    res.status(200).json(new ApiResponse(200, { requests }, 'Your requests fetched successfully'));
  } catch (err) {
    next(err);
  }
}

export async function getRequestById(req, res, next) {
  try {
    const requestDoc = await Request.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('aiRecommendation');

    if (!requestDoc) {
      throw new ApiError(404, 'Service request not found.');
    }

    if (
      req.user.role !== 'admin' &&
      requestDoc.customer._id.toString() !== req.user._id.toString()
    ) {
      throw new ApiError(403, 'You are not authorized to view this request.');
    }

    res.status(200).json(new ApiResponse(200, { request: requestDoc }, 'Request fetched'));
  } catch (err) {
    next(err);
  }
}

export async function getAllRequests(_req, res, next) {
  try {
    const requests = await Request.find()
      .populate('customer', 'name email phone')
      .populate('aiRecommendation')
      .sort({ createdAt: -1 });

    res.status(200).json(new ApiResponse(200, { requests }, 'All requests fetched successfully'));
  } catch (err) {
    next(err);
  }
}
