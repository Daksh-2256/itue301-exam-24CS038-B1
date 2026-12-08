import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

const STATUS_COLORS = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  'checked-in': { backgroundColor: '#ccfbf1', color: '#0f766e' },
  'in-consultation': { backgroundColor: '#ffedd5', color: '#c2410c' },
  completed: { backgroundColor: '#dcfce7', color: '#15803d' },
  cancelled: { backgroundColor: '#e5e7eb', color: '#4b5563' },
};

const NEXT_ACTION_LABEL = {
  booked: 'Move to Checked-In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
};

function formatDateDDMMYYYY(dateValue) {
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return String(dateValue);
  const day = String(dt.getUTCDate()).padStart(2, '0');
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const year = dt.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { role, token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    if (role !== 'doctor' || !token) return;
    let ignore = false;

    async function loadDoctorData() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/appointments/doctor`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Unable to load doctor schedule.');
        }
        if (!ignore) {
          setDoctor(data.doctor);
          setAppointments(data.appointments || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load doctor schedule.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDoctorData();
    return () => {
      ignore = true;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  async function handleToggleAvailability() {
    if (!doctor) return;
    setActionMsg('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/doctors/${doctor._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not update availability.');
        return;
      }
      setDoctor(data.doctor);
      setActionMsg(
        `Availability updated: ${data.doctor.isAvailable ? 'Available' : 'Unavailable'}`
      );
    } catch {
      setError('Unable to update availability.');
    }
  }

  async function handleAdvanceStatus(appointmentId) {
    setActionMsg('');
    setError('');
    try {
      const res = await fetch(
        `${API_URL}/appointments/${appointmentId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not update appointment status.');
        return;
      }
      setAppointments((prev) =>
        prev.map((item) =>
          item._id === data.appointment._id ? data.appointment : item
        )
      );
      setActionMsg(
        `Appointment ${data.appointment.appointmentNo} moved to ${data.appointment.status}.`
      );
    } catch {
      setError('Unable to update appointment status.');
    }
  }

  return (
    <div className="container">
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '12px',
          }}
        >
          <div>
            <h2 style={{ marginBottom: '4px' }}>Doctor Panel</h2>
            <p className="muted" style={{ margin: 0 }}>
              Signed in as {doctor?.name || user?.name}
              {doctor ? ` — ${doctor.specialization} (₹${doctor.consultationFee})` : ''}
            </p>
          </div>

          {doctor && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                className="pill"
                style={
                  doctor.isAvailable
                    ? STATUS_COLORS.completed
                    : STATUS_COLORS.cancelled
                }
              >
                {doctor.isAvailable ? 'Available' : 'Unavailable'}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleToggleAvailability}
              >
                Toggle Availability
              </button>
            </div>
          )}
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {actionMsg && <div className="alert alert-success">{actionMsg}</div>}

        <h3 style={{ marginTop: '16px' }}>Appointment Queue</h3>
        {loading && <p className="muted">Loading appointments...</p>}
        {!loading && appointments.length === 0 && (
          <p className="muted">No appointments booked for you yet.</p>
        )}

        {!loading &&
          appointments.map((appt) => {
            const pillStyle =
              STATUS_COLORS[appt.status] || STATUS_COLORS.cancelled;
            const nextLabel = NEXT_ACTION_LABEL[appt.status];

            return (
              <div key={appt._id} className="appointment-card">
                <div className="appointment-header">
                  <div>
                    <strong>#{appt.appointmentNo}</strong>
                    {appt.visitType === 'video' && (
                      <span className="video-tag">VIDEO</span>
                    )}
                  </div>
                  <span className="pill" style={pillStyle}>
                    {appt.status}
                  </span>
                </div>

                <div className="appointment-meta">
                  <div>
                    <span className="muted">Patient: </span>
                    <strong>{appt.patientId?.name || 'Patient'}</strong>
                  </div>
                  <div>
                    <span className="muted">Phone: </span>
                    {appt.patientId?.phone || '—'}
                  </div>
                  <div>
                    <span className="muted">Date: </span>
                    {formatDateDDMMYYYY(appt.date)}
                  </div>
                  <div>
                    <span className="muted">Time Slot: </span>
                    {appt.timeSlot}
                  </div>
                  <div>
                    <span className="muted">Visit Type: </span>
                    {appt.visitType}
                  </div>
                  <div>
                    <span className="muted">Fee: </span>₹{appt.fee}
                  </div>
                </div>

                {nextLabel && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleAdvanceStatus(appt._id)}
                  >
                    {nextLabel}
                  </button>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
