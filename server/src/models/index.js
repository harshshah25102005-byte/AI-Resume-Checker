const mongoose = require('mongoose');
const { Schema } = mongoose;

const User = mongoose.model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true }));

const Resume = mongoose.model('Resume', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  title: { type: String, required: true, trim: true },
  targetRole: { type: String, default: '' },
  versionCount: { type: Number, default: 0 },
}, { timestamps: true }));

const versionSchema = new Schema({
  resume: { type: Schema.Types.ObjectId, ref: 'Resume', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  number: { type: Number, required: true },
  source: { type: String, enum: ['upload', 'rewrite'], required: true },
  fileName: { type: String, default: '' },
  text: { type: String, required: true },
  parsed: { type: Schema.Types.Mixed, required: true },
  analysis: { type: Schema.Types.Mixed, required: true },
  score: { type: Number, required: true },
  parentNumber: { type: Number, default: null },
  appliedRewrites: { type: [String], default: [] },
}, { timestamps: { createdAt: true, updatedAt: false } });
versionSchema.index({ resume: 1, number: 1 }, { unique: true });
// Versions are immutable: block every update path after creation.
versionSchema.pre('save', function (next) { next(this.isNew ? undefined : new Error('Versions are immutable')); });
versionSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne'], function () { throw new Error('Versions are immutable'); });
const Version = mongoose.model('Version', versionSchema);

const Activity = mongoose.model('Activity', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  type: { type: String, enum: ['resume_created', 'version_uploaded', 'rewrite_applied', 'resume_deleted'], required: true },
  resume: { type: Schema.Types.ObjectId, ref: 'Resume' },
  title: String,
  number: Number,
  meta: Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } }));

module.exports = { User, Resume, Version, Activity };
