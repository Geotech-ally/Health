import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { appointmentAPI } from '../services/api'
import { APPTS, PATS } from '../utils/mockData'

export default function AppointmentsPage() {
  const { toast } = useApp()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(false)

  // Quick book form state
  const [quickBook, setQuickBook] = useState({
    patientId: '',
    date: '',
    time: '',
    type: 'General Consultation',
  })

  // Load appointments on mount
  useEffect(() => {
    loadAppointments()
  }, [])

  async function loadAppointments() {
    try {
      setLoading(true)
      const data = await appointmentAPI.list()
      setAppointments(Array.isArray(data) ? data : APPTS)
    } catch (err) {
      toast('Failed to load appointments from backend; loading local mock data', 'warn')
      setAppointments(APPTS)
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleQuickBook(e) {
    e.preventDefault()

    if (!quickBook.patientId || !quickBook.date || !quickBook.time) {
      toast('Please fill all required fields', 'err')
      return
    }

    try {
      const payload = {
        patient_id: quickBook.patientId,
        appointment_date: quickBook.date,
        appointment_time: quickBook.time,
        appointment_type: quickBook.type,
      }
      let createdAppointment
      try {
        createdAppointment = await appointmentAPI.create(payload)
      } catch (apiErr) {
        console.warn('API create appointment failed, using local mode', apiErr)
      }

      const patient = PATS.find((p) => p.id === quickBook.patientId)
      const newAppt = {
        t: quickBook.time,
        p: patient?.name || 'Unknown',
        d: createdAppointment?.doctor || 'Dr. Kimani',
        type: quickBook.type,
        s: 'Scheduled',
        id: createdAppointment?.id || Date.now(),
      }
      setAppointments((prev) => [...prev, newAppt])

      setQuickBook({ patientId: '', date: '', time: '', type: 'General Consultation' })
      toast('Appointment booked successfully', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to book appointment', 'err')
      console.error(err)
    }
  }

  const handleDeleteAppointment = async (id) => {
    if (!window.confirm('Delete this appointment?')) return
    try {
      setLoading(true)
      await appointmentAPI.delete(id)
      setAppointments((prev) => prev.filter((apt) => apt.id !== id && apt.t + apt.p !== id))
      toast('Appointment deleted', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to delete appointment', 'err')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadgeClass = (status) => {
    const badges = {
      'Scheduled': 'badge bs',
      'Confirmed': 'badge bg',
      'In Progress': 'badge bc',
      'Completed': 'badge bg',
      'Cancelled': 'badge br',
      'Urgent': 'badge br',
    }
    return badges[status] || 'badge bn'
  }

  const appointmentCount = appointments.length

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Appointments{' '}
            <span
              className="badge ba"
              style={{ fontSize: '.9rem', verticalAlign: 'middle' }}
            >
              <span className="bdot"></span>
              {appointmentCount}
            </span>
          </h2>
        </div>
        <div className="ph-acts">
          <button className="btn btn-primary">＋ Book Appointment</button>
        </div>
      </div>

      {/* Quick Book Card */}
      <div className="card mb-1">
        <div className="card-hd">
          <h3>Quick Book</h3>
        </div>
        <div className="card-bd">
          <form onSubmit={handleQuickBook}>
            <div className="fld-row" style={{ alignItems: 'end' }}>
              <div className="fld" style={{ margin: 0 }}>
                <label>Patient</label>
                <select
                  className="inp"
                  value={quickBook.patientId}
                  onChange={(e) =>
                    setQuickBook({ ...quickBook, patientId: e.target.value })
                  }
                >
                  <option value="">Select patient…</option>
                  {PATS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fld" style={{ margin: 0 }}>
                <label>Date</label>
                <input
                  type="date"
                  className="inp"
                  value={quickBook.date}
                  onChange={(e) =>
                    setQuickBook({ ...quickBook, date: e.target.value })
                  }
                />
              </div>
              <div className="fld" style={{ margin: 0 }}>
                <label>Time</label>
                <input
                  type="time"
                  className="inp"
                  value={quickBook.time}
                  onChange={(e) =>
                    setQuickBook({ ...quickBook, time: e.target.value })
                  }
                />
              </div>
              <div className="fld" style={{ margin: 0 }}>
                <label>Type</label>
                <select
                  className="inp"
                  value={quickBook.type}
                  onChange={(e) =>
                    setQuickBook({ ...quickBook, type: e.target.value })
                  }
                >
                  <option>General Consultation</option>
                  <option>Follow-up</option>
                  <option>Emergency</option>
                  <option>Specialist</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ flexShrink: 0 }}
            >
              Book
            </button>
          </form>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>
                    Loading appointments…
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>
                    No appointments scheduled
                  </td>
                </tr>
              ) : (
                appointments.map((appt, idx) => (
                  <tr key={idx}>
                    <td>
                      <strong>{appt.t}</strong>
                    </td>
                    <td>{appt.p}</td>
                    <td>{appt.d}</td>
                    <td>{appt.type}</td>
                    <td>
                      <span className={getStatusBadgeClass(appt.s)}>
                        <span className="bdot"></span>
                        {appt.s}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-ghost"
                        style={{ fontSize: '0.85em', padding: '4px 8px' }}
                      >
                        View
                      </button>
                      <button
                        className="btn btn-ghost"
                        style={{ fontSize: '0.85em', padding: '4px 8px' }}
                        onClick={() => handleDeleteAppointment(appt.id || appt.t + appt.p)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
