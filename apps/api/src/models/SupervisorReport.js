import mongoose from 'mongoose';

const supervisorReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    supervisorRole: { type: String, default: 'service_sup' },
    targetType: { type: String, enum: ['booking', 'technician', 'franchise'], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    targetLabel: { type: String, default: '' },
    issueCategory: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    adminDirective: { type: String, default: '' },
    bookingCode: { type: String, default: '' },
    delayReason: { type: String, default: '' },
    delayEta: { type: String, default: '' },
    repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    repliedByName: { type: String, default: '' },
    repliedByCode: { type: String, default: '' },
    franchiseReplyAt: { type: Date, default: null },
    reviewStatus: {
      type: String,
      enum: ['awaiting_reply', 'pending_review', 'approved', 'escalated'],
      default: 'awaiting_reply',
    },
    supervisorReviewNote: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedByName: { type: String, default: '' },
    reviewedAt: { type: Date, default: null },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const SupervisorReport = mongoose.model('SupervisorReport', supervisorReportSchema);
