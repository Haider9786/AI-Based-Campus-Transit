const express = require('express');
const Student = require('../models/Student');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/students - list students
router.get('/', auth, async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    console.error('List students error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/students - create student
router.post('/', auth, async (req, res) => {
  try {
    const { code, rollNo, name, department, phone, email, status, defaultRouteId } = req.body;
    if (!code || !rollNo || !name) return res.status(400).json({ message: 'code, rollNo and name are required' });

    const exists = await Student.findOne({ $or: [{ code }, { rollNo }] });
    if (exists) return res.status(400).json({ message: 'Student code or roll number already exists' });

    const student = await Student.create({ code, rollNo, name, department, phone, email, status, defaultRouteId });

    // Real-time: notify all clients about new student
    const io = req.app.get('io');
    if (io) {
      io.emit('student:created', student);
      io.to('admins').emit('dashboard:update', { type: 'student', action: 'created', data: student });
      io.to('students').emit('student:created', student);
    }

    res.status(201).json(student);
  } catch (err) {
    console.error('Create student error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/students/:id - update student
router.put('/:id', auth, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    // Real-time: notify all clients about updated student
    const io = req.app.get('io');
    if (io) {
      io.emit('student:updated', student);
      io.to('admins').emit('dashboard:update', { type: 'student', action: 'updated', data: student });
      io.to(`student:${student._id}`).emit('student:profile', student);
      io.to('students').emit('student:updated', student);
    }

    res.json(student);
  } catch (err) {
    console.error('Update student error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/students/:id - delete student
router.delete('/:id', auth, async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    // Real-time: notify all clients about deleted student
    const io = req.app.get('io');
    if (io) {
      io.emit('student:deleted', { _id: student._id });
      io.to('admins').emit('dashboard:update', { type: 'student', action: 'deleted', data: { _id: student._id } });
      io.to(`student:${student._id}`).emit('student:removed');
      io.to('students').emit('student:deleted', { _id: student._id });
    }

    res.json({ message: 'Student deleted' });
  } catch (err) {
    console.error('Delete student error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
