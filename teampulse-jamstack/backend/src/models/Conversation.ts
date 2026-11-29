import { Schema, model } from 'mongoose';

const conversationSchema = new Schema(
  {
    type: { type: String, enum: ['direct', 'team'], required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    team: { type: Schema.Types.ObjectId, ref: 'Team' },
    /** Sorted "idA:idB" key; the unique index guarantees one direct conversation per pair. */
    directKey: { type: String },
  },
  { timestamps: true },
);
conversationSchema.index(
  { directKey: 1 },
  { unique: true, partialFilterExpression: { directKey: { $type: 'string' } } },
);
conversationSchema.index({ team: 1 }, { unique: true, partialFilterExpression: { type: 'team' } });
conversationSchema.index({ participants: 1, updatedAt: -1 });

export const Conversation = model('Conversation', conversationSchema);
