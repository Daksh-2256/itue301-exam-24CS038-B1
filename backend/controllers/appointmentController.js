const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const appointmentEvents = require('../events/appointmentEvents');
const { STATUS_TRANSITION_ORDER } = require('../utils/constants');

/**
 * Generate a unique MediSlot appointment number (e.g. MS1733645123456).
 */
function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

/**
 * POST /api/v1/appointments
 * Books an appointment for the logged-in patient, computes fee server-side,
 * prevents slot clashes, and emits an asynchronous reminder event.
 */
async function bookAppointment(req, res, next) {
  try {
    const { doctorId, timeSlot, visitType } = req.body;
    const normalizedDate = req.normalizedDate;
    const resolvedVisitType = visitType || 'in-person';

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is not currently available.',
      });
    }

    const existingBooking = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: 'This doctor and time slot is already booked. Please choose another slot.',
      });
    }

    const computedFee =
      resolvedVisitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date: normalizedDate,
      timeSlot,
      visitType: resolvedVisitType,
      fee: computedFee,
      status: 'booked',
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/appointments/my
 * Lists the logged-in patient's appointments sorted newest first with doctor details.
 */
async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/appointments/doctor
 * Lists appointments assigned to the logged-in doctor account.
 */
async function getDoctorAppointments(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Doctor user account not found.',
      });
    }

    let doctor = null;
    if (user.doctorId) {
      doctor = await Doctor.findById(user.doctorId).lean();
    }
    if (!doctor) {
      doctor = await Doctor.findOne({ name: user.name }).lean();
    }
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'No linked doctor profile found for this account.',
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: 1, timeSlot: 1 })
      .populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      doctor,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels a booked appointment owned by the logged-in user.
 */
async function cancelAppointment(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked appointments can be cancelled (current status: ${appointment.status}).`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/status
 * Advances an appointment one step forward in the clinical workflow:
 * booked -> checked-in -> in-consultation -> completed.
 */
async function updateAppointmentStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const currentIndex = STATUS_TRANSITION_ORDER.indexOf(appointment.status);
    if (currentIndex === -1 || currentIndex === STATUS_TRANSITION_ORDER.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance appointment from status '${appointment.status}'.`,
      });
    }

    const nextStatus = STATUS_TRANSITION_ORDER[currentIndex + 1];
    const requestedStatus = req.body?.status;

    if (requestedStatus !== undefined && requestedStatus !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${requestedStatus}'. Next valid status is '${nextStatus}'.`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
