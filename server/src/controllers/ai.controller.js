import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import Request from '../models/Request.js';
import {
  analyzeCustomerRequest,
  saveRecommendationForRequest,
} from '../services/ai.service.js';

export async function classifyRequest(req, res, next) {
  try {
    const analysis = await analyzeCustomerRequest(req.body.description);
    res.status(200).json(
      new ApiResponse(
        200,
        {
          category: analysis.category,
          priority: analysis.priority,
          summary: analysis.summary,
          aiAvailable: analysis.aiAvailable,
          ...(analysis.warning && { warning: analysis.warning }),
        },
        analysis.aiAvailable
          ? 'Request classified successfully'
          : 'AI unavailable; fallback classification returned'
      )
    );
  } catch (err) {
    next(err);
  }
}

export async function recommendServices(req, res, next) {
  try {
    const { description, requestId } = req.body;

    let linkedRequest = null;
    if (requestId) {
      linkedRequest = await Request.findById(requestId);
      if (!linkedRequest) {
        throw new ApiError(404, 'Referenced request not found.');
      }
      if (
        req.user.role !== 'admin' &&
        linkedRequest.customer.toString() !== req.user._id.toString()
      ) {
        throw new ApiError(403, 'You are not authorized to analyze this request.');
      }
    }

    const analysis = await analyzeCustomerRequest(description);

    let recommendationRecord = null;
    if (linkedRequest) {
      recommendationRecord = await saveRecommendationForRequest(linkedRequest._id, analysis);
      linkedRequest.category = analysis.category;
      linkedRequest.priority = analysis.priority;
      linkedRequest.aiRecommendation = recommendationRecord._id;
      if (analysis.aiAvailable && linkedRequest.status === 'submitted') {
        linkedRequest.status = 'classified';
      }
      await linkedRequest.save();
    }

    res.status(200).json(
      new ApiResponse(
        200,
        {
          ...analysis,
          recommendationId: recommendationRecord?._id || null,
        },
        analysis.aiAvailable
          ? 'AI recommendations generated successfully'
          : 'AI unavailable; you can still browse and book services manually'
      )
    );
  } catch (err) {
    next(err);
  }
}

export async function ragSearchServices(req, res, next) {
  try {
    const { description } = req.body;
    const analysis = await analyzeCustomerRequest(description, { strictPinecone: true });
    res.status(200).json(
      new ApiResponse(
        200,
        analysis,
        analysis.aiAvailable
          ? 'Pinecone RAG search completed successfully'
          : 'AI unavailable; showing Pinecone chunk matches'
      )
    );
  } catch (err) {
    next(err);
  }
}
