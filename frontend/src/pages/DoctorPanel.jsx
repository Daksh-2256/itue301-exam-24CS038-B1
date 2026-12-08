import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { role, user } = useAuth();

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Doctor Panel</h2>
        <p className="muted">Signed in as {user?.name}</p>
        <div
          style={{
            padding: '16px',
            border: '1px dashed #cbd5e1',
            borderRadius: '4px',
            backgroundColor: '#f8fafc',
          }}
        >
          <h3 style={{ marginBottom: '6px' }}>Appointment Status Updates</h3>
          <p className="muted" style={{ margin: 0 }}>
            Placeholder for doctor consultation queue and forward-only status
            updates (booked → checked-in → in-consultation → completed).
          </p>
        </div>
      </div>
    </div>
  );
}
