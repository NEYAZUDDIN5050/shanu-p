// server/routes/adminRoutes.js
import express from 'express';
import rateLimit from 'express-rate-limit';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  adminLogin,
  getStats,
  getAppointments,
  updateAppointmentStatus,
  deleteAppointment,
} from '../controllers/adminController.js';

const router = express.Router();

// Slow down password guessing: 10 attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again in 15 minutes.' },
});

router.post('/login', loginLimiter, adminLogin);

// Everything below requires a valid admin token
router.use(requireAdmin);
router.get('/stats', getStats);
router.get('/appointments', getAppointments);
router.patch('/appointments/:id/status', updateAppointmentStatus);
router.delete('/appointments/:id', deleteAppointment);

export default router;