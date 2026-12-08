const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

// Forward-only progression order (cancelled is handled by /cancel only)
const STATUS_TRANSITION_ORDER = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
];

const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = {
  ALLOWED_TIME_SLOTS,
  ALLOWED_VISIT_TYPES,
  APPOINTMENT_STATUSES,
  STATUS_TRANSITION_ORDER,
  DOCTORS_CACHE_KEY,
};
