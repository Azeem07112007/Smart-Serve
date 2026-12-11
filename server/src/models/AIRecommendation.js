import mongoose from 'mongoose';

const suggestedServiceSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    serviceName: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const aiRecommendationSchema = new mongoose.Schema(
  {
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      required: true,
      unique: true,
    },
    provider: {
      type: String,
      default: 'gemini',
    },
    model: {
      type: String,
      default: 'gemini-3.5-flash-lite',
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    suggestedServices: {
      type: [suggestedServiceSchema],
      default: [],
    },
    rawStatus: {
      type: String,
      enum: ['success', 'fallback', 'failed'],
      default: 'success',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const AIRecommendation = mongoose.model('AIRecommendation', aiRecommendationSchema);
export default AIRecommendation;
