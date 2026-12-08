const STATUS_COLORS = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  'checked-in': { backgroundColor: '#ccfbf1', color: '#0f766e' },
  'in-consultation': { backgroundColor: '#ffedd5', color: '#c2410c' },
  completed: { backgroundColor: '#dcfce7', color: '#15803d' },
  cancelled: { backgroundColor: '#e5e7eb', color: '#4b5563' },
};

function formatDateDDMMYYYY(dateValue) {
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return String(dateValue);
  const day = String(dt.getUTCDate()).padStart(2, '0');
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const year = dt.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <div className="appointment-card">
      <div className="appointment-header">
        <div>
          <strong>#{appointmentNo}</strong>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span className="pill" style={pillStyle}>
          {status}
        </span>
      </div>

      <div className="appointment-meta">
        <div>
          <span className="muted">Doctor: </span>
          <strong>{doctorName}</strong>
        </div>
        <div>
          <span className="muted">Date: </span>
          {formatDateDDMMYYYY(date)}
        </div>
        <div>
          <span className="muted">Time Slot: </span>
          {timeSlot}
        </div>
        <div>
          <span className="muted">Visit Type: </span>
          {visitType}
        </div>
        <div>
          <span className="muted">Fee: </span>₹{fee}
        </div>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
