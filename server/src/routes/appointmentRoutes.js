import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createAppointment,
  deleteAppointment,
  getAppointmentById,
  getAppointments,
  updateAppointment,
} from '../controllers/appointmentController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { appointmentCreateRules } from '../middleware/validators.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

// Stops bots from spamming the booking form: 10 per hour per IP
const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

// PUBLIC: the only route visitors can use
router.post('/', bookingLimiter, validate(appointmentCreateRules), asyncHandler(createAppointment));

// ADMIN ONLY: everything below needs a valid admin token
router.use(requireAdmin);
router.get('/', asyncHandler(getAppointments));
router.get('/:id', asyncHandler(getAppointmentById));
router.put('/:id', asyncHandler(updateAppointment));
router.delete('/:id', asyncHandler(deleteAppointment));

export default router;