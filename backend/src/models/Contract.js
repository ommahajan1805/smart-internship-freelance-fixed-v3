const mongoose = require('mongoose');
const { Schema } = mongoose;

const milestoneSchema = new Schema(
  {
    title: { type: String, required: true },
    status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    dueDate: { type: String, default: '' },
  },
  { _id: true }
);

const contractSchema = new Schema(
  {
    bidId: { type: Schema.Types.ObjectId, ref: 'Bid', required: true, unique: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'FreelanceProject', required: true },
    freelancerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'active', 'completed', 'cancelled'], default: 'pending' },
    scope: { type: String, default: '' },
    budget: { type: Number, required: true },
    timeline: { type: String, default: '' },
    milestones: { type: [milestoneSchema], default: [] },
  },
  { timestamps: true }
);

contractSchema.index({ freelancerId: 1 });
contractSchema.index({ clientId: 1 });

module.exports = mongoose.models.Contract || mongoose.model('Contract', contractSchema);
