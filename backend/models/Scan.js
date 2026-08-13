const mongoose = require('mongoose');

const scanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    input: {
      type: String,
      required: true,
      trim: true,
    },
    inputType: {
      type: String,
      enum: ['url', 'sms', 'email'],
      required: true,
    },
    agentResults: {
      structure: {
        riskIndicators: [String],
        score: Number,
        details: String,
      },
      content: {
        riskIndicators: [String],
        score: Number,
        details: String,
      },
      reputation: {
        riskIndicators: [String],
        score: Number,
        details: String,
      },
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    verdict: {
      type: String,
      enum: ['safe', 'suspicious', 'phishing', 'smishing'],
      required: true,
    },
    explanation: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.models.Scan || mongoose.model('Scan', scanSchema);
