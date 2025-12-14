const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
		email: { type: String, required: true, unique: true, lowercase: true },
		role: {
			type: String,
			enum: ['admin', 'manager'],
			default: 'admin',
		},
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
