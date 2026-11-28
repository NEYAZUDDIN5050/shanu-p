// server/controllers/adminController.js
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/admin/login
export async function adminLogin(req, res) {
  try {
    // Env vars read inside the function on purpose
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
    const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
    const JWT_SECRET = process.env.JWT_SECRET;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH || !JWT_SECRET) {
      return res.status(500).json({ message: 'Admin login is not configured' });
    }

    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Always run bcrypt so response time doesn't reveal whether the email matched
    const passwordOk = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
    const emailOk = email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();

    if (!emailOk || !passwordOk) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign({ role: 'admin', email: ADMIN_EMAIL }, JWT_SECRET, {
      expiresIn: '8h',
    });
    return res.json({ token });
  } catch (err) {
    console.error('adminLogin error:', err.message);
    return res.status(500).json({ message: 'Login failed' });
  }
}

// GET /api/admin/stats
export async function getStats(req, res) {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const [total, pending, completed, today] = await Promise.all([
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: 'pending' }),
      Appointment.countDocuments({ status: 'completed' }),
      Appointment.countDocuments({ date: { $gte: startOfDay, $lt: endOfDay } }),
    ]);

    res.json({ total, pending, completed, today });
  } catch (err) {
    console.error('getStats error:', err.message);
    res.status(500).json({ message: 'Could not load stats' });
  }
}

// GET /api/admin/appointments?page=1&limit=10&search=&status=
export async function getAppointments(req, res) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';

    const filter = {};
    if (STATUSES.includes(status)) filter.status = status;
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { phone: rx }, { email: rx }, { therapyType: rx }];
    }

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    res.json({ appointments, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
  } catch (err) {
    console.error('getAppointments error:', err.message);
    res.status(500).json({ message: 'Could not load appointments' });
  }
}

// PATCH /api/admin/appointments/:id/status
export async function updateAppointmentStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid appointment id' });
    }
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updated = await Appointment.findByIdAndUpdate(id, { status }, { new: true }).lean();
    if (!updated) return res.status(404).json({ message: 'Appointment not found' });

    res.json(updated);
  } catch (err) {
    console.error('updateAppointmentStatus error:', err.message);
    res.status(500).json({ message: 'Could not update status' });
  }
}

// DELETE /api/admin/appointments/:id
export async function deleteAppointment(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid appointment id' });
    }

    const deleted = await Appointment.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'Appointment not found' });

    res.json({ message: 'Appointment deleted' });
  } catch (err) {
    console.error('deleteAppointment error:', err.message);
    res.status(500).json({ message: 'Could not delete appointment' });
  }
}