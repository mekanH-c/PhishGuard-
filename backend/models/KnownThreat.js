const mongoose = require('mongoose');

const knownThreatSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['phishing', 'smishing', 'suspicious'],
      required: true,
    },
    confirmedCount: {
      type: Number,
      default: 1,
    },
    firstSeen: {
      type: Date,
      default: Date.now,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    sampleExplanation: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.models.KnownThreat || mongoose.model('KnownThreat', knownThreatSchema);
