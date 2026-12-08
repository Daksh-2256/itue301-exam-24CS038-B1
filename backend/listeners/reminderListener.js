const appointmentEvents = require('../events/appointmentEvents');

/**
 * Simulates an asynchronous 2-second SMS reminder without blocking HTTP responses.
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const dateLabel =
      date instanceof Date ? date.toISOString().slice(0, 10) : String(date);

    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Appointment ${appointmentNo} with ${doctorName} on ${dateLabel} at ${timeSlot}`
    );

    await delay(2000);

    console.log(
      `[REMINDER] done  | ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
    );
  } catch (err) {
    console.error(
      `[REMINDER] error | ${new Date().toISOString()} | ${err.message}`
    );
  }
});
