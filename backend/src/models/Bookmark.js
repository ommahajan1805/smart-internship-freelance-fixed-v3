const mongoose = require('mongoose');
const { Schema } = mongoose;

const bookmarkSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['internship', 'project'], required: true },
    itemId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);

bookmarkSchema.index({ studentId: 1, kind: 1, itemId: 1 }, { unique: true });

module.exports = mongoose.models.Bookmark || mongoose.model('Bookmark', bookmarkSchema);
