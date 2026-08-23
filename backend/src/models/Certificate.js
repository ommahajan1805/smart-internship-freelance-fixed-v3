const mongoose = require('mongoose');
const { Schema } = mongoose;

const certificateSchema = new Schema(
  {
    certificateId: { type: String, required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    internshipId: { type: Schema.Types.ObjectId, ref: 'Internship', required: true },
    issuedAt: { type: Date, default: Date.now },
    url: { type: String, default: '' },
  },
  { timestamps: true }
);

certificateSchema.index({ certificateId: 1 }, { unique: true });

module.exports = mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema);
