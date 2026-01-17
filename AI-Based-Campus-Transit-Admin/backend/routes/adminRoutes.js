const express = require('express');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const AuditLog = require('../models/AuditLog');
const auth = require('../middleware/auth');

const router = express.Router();

const requireAdminRole = (req, res, next) => {
  if (req.admin?.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
};

// GET /api/admin/me - get current admin profile
router.get('/me', auth, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin._id).select('-passwordHash');
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    res.json(admin);
  } catch (err) {
    console.error('Get admin profile error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/admin/me - update current admin profile
router.put('/me', auth, async (req, res) => {
  try {
    const { name, email, phone, department, notificationPrefs } = req.body;

    const updates = {};
    if (typeof name === 'string') updates.name = name;
    if (typeof email === 'string') updates.email = email;
    if (typeof phone === 'string') updates.phone = phone;
    if (typeof department === 'string') updates.department = department;
    if (notificationPrefs && typeof notificationPrefs === 'object') {
      updates.notificationPrefs = notificationPrefs;
    }

    const admin = await Admin.findByIdAndUpdate(req.admin._id, updates, {
      new: true,
      runValidators: true,
    }).select('-passwordHash');

    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    await AuditLog.create({
      actorType: 'admin',
      actorId: req.admin._id,
      action: 'update_profile',
      entity: 'Admin',
      entityId: req.admin._id,
      meta: { fields: Object.keys(updates) },
    });

    res.json(admin);
  } catch (err) {
    console.error('Update admin profile error:', err.message);
    res.status(500).json({ message: err.code === 11000 ? 'Email already exists' : 'Server error' });
  }
});

// POST /api/admin/change-password - change password
router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'currentPassword and newPassword are required' });
    }

    const admin = await Admin.findById(req.admin._id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    const ok = await admin.comparePassword(currentPassword);
    if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });

    const salt = await bcrypt.genSalt(10);
    admin.passwordHash = await bcrypt.hash(newPassword, salt);
    await admin.save();

    await AuditLog.create({
      actorType: 'admin',
      actorId: req.admin._id,
      action: 'change_password',
      entity: 'Admin',
      entityId: req.admin._id,
    });

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('Change password error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/admin/backup - create backup (metadata only)
router.post('/backup', auth, async (req, res) => {
  try {
    const admin = await Admin.findByIdAndUpdate(
      req.admin._id,
      { lastBackupAt: new Date() },
      { new: true }
    ).select('-passwordHash');

    await AuditLog.create({
      actorType: 'admin',
      actorId: req.admin._id,
      action: 'create_backup',
      entity: 'System',
      meta: { at: new Date().toISOString() },
    });

    res.json({ message: 'Backup created', lastBackupAt: admin?.lastBackupAt || null });
  } catch (err) {
    console.error('Create backup error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/users - list admins
router.get('/users', auth, requireAdminRole, async (req, res) => {
  try {
    const admins = await Admin.find().select('-passwordHash').sort({ createdAt: -1 });
    res.json(admins);
  } catch (err) {
    console.error('List admins error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/admin/users - create admin user
router.post('/users', auth, requireAdminRole, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email and password are required' });
    }

    const existing = await Admin.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Admin with this email already exists' });

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const admin = await Admin.create({
      name,
      email,
      role: role || 'manager',
      passwordHash,
    });

    await AuditLog.create({
      actorType: 'admin',
      actorId: req.admin._id,
      action: 'create_admin',
      entity: 'Admin',
      entityId: admin._id,
      meta: { email: admin.email, role: admin.role },
    });

    res.status(201).json({
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      createdAt: admin.createdAt,
    });
  } catch (err) {
    console.error('Create admin user error:', err.message);
    res.status(500).json({ message: err.code === 11000 ? 'Email already exists' : 'Server error' });
  }
});

// DELETE /api/admin/users/:id - delete admin user
router.delete('/users/:id', auth, requireAdminRole, async (req, res) => {
  try {
    const { id } = req.params;

    if (String(req.admin._id) === String(id)) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    const deleted = await Admin.findByIdAndDelete(id).select('-passwordHash');
    if (!deleted) return res.status(404).json({ message: 'User not found' });

    await AuditLog.create({
      actorType: 'admin',
      actorId: req.admin._id,
      action: 'delete_admin',
      entity: 'Admin',
      entityId: deleted._id,
      meta: { email: deleted.email, role: deleted.role },
    });

    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('Delete admin user error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
