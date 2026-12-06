import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps secrets out of every query unless asked for with .select('+field').
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: { type: String, default: '' },
    // Part of every session token. Incrementing it signs the user out everywhere
    // (after a password change or reset).
    tokenVersion: { type: Number, default: 0, select: false },
    // Only a SHA-256 hash of the reset token is stored, so a database leak
    // does not hand out working reset links.
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    avatarUrl: this.avatarUrl,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.models.User ?? mongoose.model('User', userSchema);
