import mongoose from 'mongoose';

const requestSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true,
      minlength: [10, 'Please provide at least 10 characters describing your issue'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['submitted', 'classified', 'booked', 'closed'],
      default: 'submitted',
      index: true,
    },
    aiRecommendation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIRecommendation',
      default: null,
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

requestSchema.index({ customer: 1, createdAt: -1 });

const Request = mongoose.model('Request', requestSchema);
export default Request;
