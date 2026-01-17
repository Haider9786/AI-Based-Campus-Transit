const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
		email: { type: String, required: true, unique: true, lowercase: true },
		phone: String,
		department: String,
		role: {
			type: String,
			enum: ['admin', 'manager'],
			default: 'admin',
		},
		notificationPrefs: {
			sos: { type: Boolean, default: true },
			maintenance: { type: Boolean, default: true },
			complaints: { type: Boolean, default: true },
			feePayments: { type: Boolean, default: false },
			emailSummaries: { type: Boolean, default: true },
		},
		lastBackupAt: Date,
		passwordHash: { type: String, required: true },
	},
	{ timestamps: true }
);

adminSchema.methods.comparePassword = async function (password) {
	return bcrypt.compare(password, this.passwordHash);
};

// Guard against model overwrite during dev reloads
const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema);

module.exports = Admin;
