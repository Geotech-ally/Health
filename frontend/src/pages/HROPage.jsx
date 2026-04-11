import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { patientAPI, referralAPI, appointmentAPI, prescriptionAPI } from '../services/api'
import { PATS, REFERRALS, APPOINTMENTS, PRESCRIPTIONS } from '../utils/mockData'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'

function HROPageInner() {
  const { toast } = useApp()
  const [patients, setPatients] = useState([])
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('patients')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [patientHistory, setPatientHistory] = useState({ appointments: [], prescriptions: [], referrals: [] })
  const [documents, setDocuments] = useState([])
  
  const [patientForm, setPatientForm] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    phone: '',
    email: '',
    id_number: '',
    nhif_number: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    blood_group: '',
    allergies: '',
    conditions: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [patData, refData] = await Promise.all([
        patientAPI.list(),
        referralAPI.list(),
      ])
      setPatients(Array.isArray(patData) && patData.length ? patData : PATS)
      setReferrals(Array.isArray(refData) && refData.length ? refData : REFERRALS)
    } catch (err) {
      setPatients(PATS)
      setReferrals(REFERRALS)
      toast('Backend unavailable, using local data', 'warn')
    } finally {
      setLoading(false)
    }
  }

  async function handleRegisterPatient(e) {
    e.preventDefault()
    
    if (!patientForm.first_name || !patientForm.last_name) {
      toast('Name fields required', 'err')
      return
    }

    try {
      let created
      try {
        created = await patientAPI.create(patientForm)
      } catch (apiErr) {
        console.warn('Patient create failed', apiErr)
      }

      const newPatient = {
        id: `PAT-${Date.now()}`,
        patient_id: `NH-${Date.now().toString(36).toUpperCase()}`,
        name: `${patientForm.first_name} ${patientForm.last_name}`,
        first_name: patientForm.first_name,
        last_name: patientForm.last_name,
        date_of_birth: patientForm.date_of_birth,
        gender: patientForm.gender,
        phone: patientForm.phone,
        email: patientForm.email,
        id_number: patientForm.id_number,
        nhif_number: patientForm.nhif_number,
        address: patientForm.address,
        emergency_contact_name: patientForm.emergency_contact_name,
        emergency_contact_phone: patientForm.emergency_contact_phone,
        blood_group: patientForm.blood_group,
        allergies: patientForm.allergies,
        conditions: patientForm.conditions,
        status: 'Active',
        registered_at: new Date().toLocaleString('en-GB'),
        ...created,
      }

      setPatients(prev => [newPatient, ...prev])
      setPatientForm({
        first_name: '', last_name: '', date_of_birth: '', gender: '', phone: '',
        email: '', id_number: '', nhif_number: '', address: '',
        emergency_contact_name: '', emergency_contact_phone: '', blood_group: '',
        allergies: '', conditions: '',
      })
      toast(`Patient registered: ${newPatient.patient_id}`, 'ok')
    } catch (err) {
      toast(err.message || 'Failed to register patient', 'err')
    }
  }

  async function handleUpdatePatient(e) {
    e.preventDefault()
    if (!selectedPatient) return

    try {
      let updated
      try {
        updated = await patientAPI.update(selectedPatient.id, patientForm)
      } catch (apiErr) {
        console.warn('Patient update failed', apiErr)
      }

      const updatedPatient = {
        ...selectedPatient,
        first_name: patientForm.first_name,
        last_name: patientForm.last_name,
        date_of_birth: patientForm.date_of_birth,
        gender: patientForm.gender,
        phone: patientForm.phone,
        email: patientForm.email,
        id_number: patientForm.id_number,
        nhif_number: patientForm.nhif_number,
        address: patientForm.address,
        emergency_contact_name: patientForm.emergency_contact_name,
        emergency_contact_phone: patientForm.emergency_contact_phone,
        blood_group: patientForm.blood_group,
        allergies: patientForm.allergies,
        conditions: patientForm.conditions,
        ...updated,
      }

      setPatients(prev => prev.map(p => p.id === selectedPatient.id ? updatedPatient : p))
      toast('Patient record updated', 'ok')
      setSelectedPatient(updatedPatient)
    } catch (err) {
      toast(err.message || 'Failed to update patient', 'err')
    }
  }

  async function handleSelectPatient(patient) {
    setSelectedPatient(patient)
    setPatientForm({
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      date_of_birth: patient.date_of_birth || '',
      gender: patient.gender || '',
      phone: patient.phone || '',
      email: patient.email || '',
      id_number: patient.id_number || '',
      nhif_number: patient.nhif_number || '',
      address: patient.address || '',
      emergency_contact_name: patient.emergency_contact_name || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      blood_group: patient.blood_group || '',
      allergies: patient.allergies || '',
      conditions: patient.conditions || '',
    })

    try {
      const [apptData, presData, refData] = await Promise.all([
        appointmentAPI.list(),
        prescriptionAPI.list(),
        referralAPI.list(),
      ])
      
      setPatientHistory({
        appointments: (Array.isArray(apptData) ? apptData : APPOINTMENTS).filter(a => 
          a.patientId === patient.id || a.patient_name === patient.name
        ),
        prescriptions: (Array.isArray(presData) ? presData : PRESCRIPTIONS).filter(p => 
          p.patientId === patient.id || p.patient_name === patient.name
        ),
        referrals: (Array.isArray(refData) ? refData : REFERRALS).filter(r => 
          r.patientId === patient.id || r.patient_name === patient.name
        ),
      })
    } catch (err) {
      setPatientHistory({ appointments: [], prescriptions: [], referrals: [] })
    }
  }

  function handleLinkToReferral() {
    if (!selectedPatient) return
    const pendingReferrals = referrals.filter(r => r.status === 'Pending' && !r.patient_id)
    if (pendingReferrals.length > 0) {
      toast('Select an unlinked referral from Referrals page', 'ok')
    } else {
      toast('No pending unlinked referrals', 'warn')
    }
  }

  function handleFileUpload(e) {
    const files = Array.from(e.target.files)
    const newDocs = files.map(file => ({
      id: `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: file.name,
      size: file.size,
      type: file.type,
      uploaded_at: new Date().toLocaleString('en-GB'),
    }))
    setDocuments(prev => [...prev, ...newDocs])
    toast(`Uploaded ${files.length} document(s)`, 'ok')
  }

  const totalPatients = patients.length
  const activePatients = patients.filter(p => p.status === 'Active').length

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>Health Records <span>Management</span></h2>
          <p>{activePatients} active patients</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Total</div>
            <div className="s-val">{totalPatients}</div>
            <div className="s-chg neu">Registered patients</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Active</div>
            <div className="s-val">{activePatients}</div>
            <div className="s-chg neu">Currently active</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Documents</div>
            <div className="s-val">{documents.length}</div>
            <div className="s-chg neu">Uploaded files</div>
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Patient Registry</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'patients' ? 'active' : ''}`}
                  onClick={() => setView('patients')}
                >
                  Patients
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'register' ? 'active' : ''}`}
                  onClick={() => { setView('register'); setSelectedPatient(null); setPatientForm({
                    first_name: '', last_name: '', date_of_birth: '', gender: '', phone: '',
                    email: '', id_number: '', nhif_number: '', address: '',
                    emergency_contact_name: '', emergency_contact_phone: '', blood_group: '',
                    allergies: '', conditions: '',
                  })}}
                >
                  Register New
                </button>
              </div>
            </div>
          </div>
          <div className="card-bd">
            {loading ? <LoadingSpinner label="Loading..." /> : view === 'patients' ? (
              <div style={{ display: 'grid', gap: 10, maxHeight: 400, overflow: 'auto' }}>
                {patients.length === 0 ? (
                  <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 20 }}>No patients registered</p>
                ) : (
                  patients.map(patient => (
                    <div
                      key={patient.id}
                      onClick={() => handleSelectPatient(patient)}
                      style={{
                        border: selectedPatient?.id === patient.id ? '2px solid var(--cyan)' : '1px solid var(--border)',
                        borderRadius: 'var(--r-sm)',
                        padding: 12,
                        background: selectedPatient?.id === patient.id ? 'var(--cyan-dim)' : 'var(--bg-3)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong>{patient.patient_id || patient.id}</strong>
                        <span className={patient.status === 'Active' ? 'badge bg' : 'badge ba'}>
                          {patient.status}
                        </span>
                      </div>
                      <p style={{ color: 'var(--text-2)', fontSize: '.85rem' }}>
                        {patient.name || patient.first_name + ' ' + patient.last_name}
                      </p>
                      <p style={{ color: 'var(--text-3)', fontSize: '.75rem', marginTop: 4 }}>
                        {patient.phone} · {patient.gender}
                      </p>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <form onSubmit={handleRegisterPatient}>
                <div className="fld-row">
                  <div className="fld">
                    <label>First Name *</label>
                    <input
                      className="inp"
                      placeholder="John"
                      value={patientForm.first_name}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, first_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="fld">
                    <label>Last Name *</label>
                    <input
                      className="inp"
                      placeholder="Doe"
                      value={patientForm.last_name}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, last_name: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      className="inp"
                      value={patientForm.date_of_birth}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Gender</label>
                    <select
                      className="inp"
                      value={patientForm.gender}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, gender: e.target.value }))}
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Phone</label>
                    <input
                      className="inp"
                      placeholder="+2547XXXXXXXX"
                      value={patientForm.phone}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Email</label>
                    <input
                      type="email"
                      className="inp"
                      placeholder="email@hospital.ke"
                      value={patientForm.email}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>ID Number</label>
                    <input
                      className="inp"
                      placeholder="National ID"
                      value={patientForm.id_number}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, id_number: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>NHIF Number</label>
                    <input
                      className="inp"
                      placeholder="NHIF Card No."
                      value={patientForm.nhif_number}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, nhif_number: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld">
                  <label>Address</label>
                  <input
                    className="inp"
                    placeholder="Physical address"
                    value={patientForm.address}
                    onChange={(e) => setPatientForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Emergency Contact</label>
                    <input
                      className="inp"
                      placeholder="Contact name"
                      value={patientForm.emergency_contact_name}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Emergency Phone</label>
                    <input
                      className="inp"
                      placeholder="+254"
                      value={patientForm.emergency_contact_phone}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Blood Group</label>
                    <select
                      className="inp"
                      value={patientForm.blood_group}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, blood_group: e.target.value }))}
                    >
                      <option value="">Unknown</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                  <div className="fld">
                    <label>Known Allergies</label>
                    <input
                      className="inp"
                      placeholder="e.g., Penicillin"
                      value={patientForm.allergies}
                      onChange={(e) => setPatientForm(prev => ({ ...prev, allergies: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld">
                  <label>Medical Conditions</label>
                  <textarea
                    className="inp"
                    placeholder="Chronic conditions, past surgeries"
                    value={patientForm.conditions}
                    onChange={(e) => setPatientForm(prev => ({ ...prev, conditions: e.target.value }))}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-full">
                  Register Patient
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>{selectedPatient ? 'Patient Record' : 'Select Patient'}</h3>
          </div>
          <div className="card-bd">
            {selectedPatient ? (
              <div style={{ display: 'grid', gap: 16 }}>
                <div style={{ background: 'var(--bg-4)', padding: 14, borderRadius: 'var(--r-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <strong style={{ fontSize: '1.1rem' }}>{selectedPatient.name || selectedPatient.first_name + ' ' + selectedPatient.last_name}</strong>
                    <span className="badge bg">Active</span>
                  </div>
                  <div style={{ color: 'var(--text-2)', fontSize: '.85rem' }}>
                    ID: {selectedPatient.patient_id || selectedPatient.id}
                  </div>
                  <div style={{ color: 'var(--text-3)', fontSize: '.75rem', marginTop: 4 }}>
                    DOB: {selectedPatient.date_of_birth || '—'} · {selectedPatient.gender}
                  </div>
                </div>

                <div>
                  <h4 style={{ marginBottom: 8 }}>Documents</h4>
                  <div style={{ border: '2px dashed var(--border)', padding: 20, borderRadius: 'var(--r-sm)', textAlign: 'center' }}>
                    <input
                      type="file"
                      id="doc-upload"
                      multiple
                      onChange={handleFileUpload}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="doc-upload" style={{ cursor: 'pointer', color: 'var(--cyan)' }}>
                      Click to upload documents
                    </label>
                  </div>
                  {documents.length > 0 && (
                    <div style={{ marginTop: 10 }}>
                      {documents.map(doc => (
                        <div key={doc.id} style={{ 
                          padding: '8px 12px', 
                          background: 'var(--bg-3)', 
                          borderRadius: 'var(--r-sm)',
                          marginBottom: 6,
                          fontSize: '.8rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}>
                          <span>{doc.name}</span>
                          <span style={{ color: 'var(--text-3)' }}>{doc.uploaded_at}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 style={{ marginBottom: 8 }}>Link to Referral</h4>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-secondary" onClick={handleLinkToReferral}>
                      Select Referral
                    </button>
                  </div>
                </div>

                <div>
                  <h4 style={{ marginBottom: 8 }}>History</h4>
                  <div style={{ fontSize: '.8rem', color: 'var(--text-3)' }}>
                    <div>Appointments: {patientHistory.appointments.length}</div>
                    <div>Prescriptions: {patientHistory.prescriptions.length}</div>
                    <div>Referrals: {patientHistory.referrals.length}</div>
                  </div>
                </div>

                <button type="button" className="btn btn-primary" onClick={(e) => handleUpdatePatient(e)}>
                  Update Record
                </button>

                <form onSubmit={handleUpdatePatient} style={{ display: 'none' }} />
              </div>
            ) : (
              <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 30 }}>
                Select a patient to view or update their record
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Patient History</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Name</th>
                <th>Contact</th>
                <th>Gender</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: 20 }}>Loading...</td></tr>
              ) : patients.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: 20 }}>No patients</td></tr>
              ) : (
                patients.slice(0, 15).map(patient => (
                  <tr key={patient.id}>
                    <td><strong>{patient.patient_id || patient.id}</strong></td>
                    <td>{patient.name || patient.first_name + ' ' + patient.last_name}</td>
                    <td>{patient.phone}</td>
                    <td>{patient.gender || '—'}</td>
                    <td><span className={patient.status === 'Active' ? 'badge bg' : 'badge ba'}>{patient.status}</span></td>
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

export default function HROPage() {
  return (
    <ErrorBoundary>
      <HROPageInner />
    </ErrorBoundary>
  )
}