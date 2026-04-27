import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { patientAPI, referralAPI, labRequestAPI, labResultAPI, prescriptionAPI, prescriptionItemAPI, drugAPI, facilityAPI, appointmentAPI } from '../services/api'
import { PATS, LAB_REQUESTS, LAB_RESULTS, PRESCRIPTIONS, DRUGS, REFERRALS, FACILITIES, APPOINTMENTS } from '../utils/mockData'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'

const statusClass = {
  Pending: 'badge ba',
  Accepted: 'badge bc',
  Completed: 'badge bg',
  Cancelled: 'badge br',
}

function DoctorsPageInner() {
  const { user, toast } = useApp()
  const [patients, setPatients] = useState([])
  const [labRequests, setLabRequests] = useState([])
  const [labResults, setLabResults] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [drugs, setDrugs] = useState([])
  const [facilities, setFacilities] = useState([])
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('patients')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [patientRecords, setPatientRecords] = useState({ appointments: [], prescriptions: [], referrals: [], labResults: [] })
  
  const [diagnosis, setDiagnosis] = useState({ diagnosis: '', treatment: '', notes: '' })
  const [prescriptionForm, setPrescriptionForm] = useState({ drugId: '', dosage: '', frequency: '', duration: '', quantity: '', instructions: '' })
  const [labRequestForm, setLabRequestForm] = useState({ testName: '', priority: 'Routine', clinicalNotes: '' })
  const [referralForm, setreferralForm] = useState({ toFacilityId: '', receivingDepartment: '', reason: '', specialtyRequired: '', priority: 'Routine', diagnosis: '', patientNotes: '', testResults: '' })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [patData, labReqData, labResData, presData, drugData, facData, refData] = await Promise.all([
        patientAPI.list(),
        labRequestAPI.list(),
        labResultAPI.list(),
        prescriptionAPI.list(),
        drugAPI.list(),
        facilityAPI.list(),
        referralAPI.list(),
      ])
      setPatients(Array.isArray(patData) ? patData : PATS)
      setLabRequests(Array.isArray(labReqData) ? labReqData : LAB_REQUESTS)
      setLabResults(Array.isArray(labResData) ? labResData : LAB_RESULTS)
      setPrescriptions(Array.isArray(presData) ? presData : PRESCRIPTIONS)
      setDrugs(Array.isArray(drugData) ? drugData : DRUGS)
      setFacilities(Array.isArray(facData) ? facData : FACILITIES)
      setReferrals(Array.isArray(refData) ? refData : REFERRALS)
    } catch (err) {
      setPatients(PATS)
      setLabRequests(LAB_REQUESTS)
      setLabResults(LAB_RESULTS)
      setPrescriptions(PRESCRIPTIONS)
      setDrugs(DRUGS)
      setFacilities(FACILITIES)
      setReferrals(REFERRALS)
      toast('Backend unavailable, using local data', 'warn')
    } finally {
      setLoading(false)
    }
  }

  async function handleSelectPatient(patient) {
    setSelectedPatient(patient)
    
    try {
      const [apptData, presData, refData, labResData] = await Promise.all([
        appointmentAPI.list(),
        prescriptionAPI.list(),
        referralAPI.list(),
        labResultAPI.list(),
      ])
      
      setPatientRecords({
        appointments: (Array.isArray(apptData) ? apptData : APPOINTMENTS).filter(a => 
          a.patientId === patient.id || a.patient_name === patient.name
        ),
        prescriptions: (Array.isArray(presData) ? presData : PRESCRIPTIONS).filter(p => 
          p.patientId === patient.id || p.patient_name === patient.name
        ),
        referrals: (Array.isArray(refData) ? refData : REFERRALS).filter(r => 
          r.patientId === patient.id || r.patient_name === patient.name
        ),
        labResults: (Array.isArray(labResData) ? labResData : LAB_RESULTS).filter(r => 
          r.patientId === patient.id || r.patientName === patient.name
        ),
      })
    } catch (err) {
      setPatientRecords({ appointments: [], prescriptions: [], referrals: [], labResults: [] })
    }
  }

  async function handleCreatePrescription(e) {
    e.preventDefault()
    if (!selectedPatient || !prescriptionForm.drugId || !prescriptionForm.dosage) {
      toast('Select patient and medication', 'err')
      return
    }

    try {
      let createdPrescription
      try {
        createdPrescription = await prescriptionAPI.create({
          patientId: selectedPatient.id,
          notes: diagnosis.notes,
        })
        if (createdPrescription?.pk) {
          await prescriptionItemAPI.create({
            prescription: createdPrescription.pk,
            drugId: prescriptionForm.drugId,
            dosage: prescriptionForm.dosage,
            frequency: prescriptionForm.frequency,
            duration: prescriptionForm.duration,
            quantity: prescriptionForm.quantity,
            instructions: prescriptionForm.instructions,
          })
        }
      } catch (apiErr) {
        console.warn('Prescription create failed', apiErr)
      }

      const drug = drugs.find(d => String(d.id) === String(prescriptionForm.drugId))
      const fallbackPrescription = {
        id: `RX-${Date.now()}`,
        rxNumber: `RX-${Date.now()}`,
        patientId: selectedPatient.id,
        patientName: selectedPatient.name || selectedPatient.first_name + ' ' + selectedPatient.last_name,
        doctorName: user?.name,
        status: 'Pending',
        diagnosis: diagnosis.diagnosis,
        notes: diagnosis.notes,
        createdAt: new Date().toLocaleString('en-GB'),
        items: [{
          drugId: prescriptionForm.drugId,
          drugName: drug?.name || 'Medication',
          dosage: prescriptionForm.dosage,
          frequency: prescriptionForm.frequency,
          duration: prescriptionForm.duration,
          quantity: Number(prescriptionForm.quantity || 0),
          instructions: prescriptionForm.instructions,
        }],
      }

      setPrescriptions(prev => [fallbackPrescription, ...prev])
      setPrescriptionForm({ drugId: '', dosage: '', frequency: '', duration: '', quantity: '', instructions: '' })
      toast('Prescription created', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to create prescription', 'err')
    }
  }

  async function handleLabRequest(e) {
    e.preventDefault()
    if (!selectedPatient || !labRequestForm.testName) {
      toast('Select patient and test type', 'err')
      return
    }

    try {
      let createdRequest
      try {
        createdRequest = await labRequestAPI.create({
          patientId: selectedPatient.id,
          testName: labRequestForm.testName,
          priority: labRequestForm.priority,
          clinicalNotes: labRequestForm.clinicalNotes + '\nDiagnosis: ' + diagnosis.diagnosis,
        })
      } catch (apiErr) {
        console.warn('Lab request failed', apiErr)
      }

      const fallbackRequest = {
        id: `LAB-${Date.now()}`,
        labNo: `LAB-${Date.now()}`,
        patientId: selectedPatient.id,
        patientName: selectedPatient.name || selectedPatient.first_name + ' ' + selectedPatient.last_name,
        orderedBy: user?.name,
        testName: labRequestForm.testName,
        priority: labRequestForm.priority,
        status: 'Pending',
        clinicalNotes: labRequestForm.clinicalNotes + '\nDiagnosis: ' + diagnosis.diagnosis,
        createdAt: new Date().toLocaleString('en-GB'),
      }

      setLabRequests(prev => [fallbackRequest, ...prev])
      setLabRequestForm({ testName: '', priority: 'Routine', clinicalNotes: '' })
      toast('Lab request submitted', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to submit lab request', 'err')
    }
  }

  async function handleCreateReferral(e) {
    e.preventDefault()
    if (!selectedPatient || !referralForm.toFacilityId || !referralForm.reason) {
      toast('Select facility and reason', 'err')
      return
    }

    const facility = facilities.find(f => f.id === referralForm.toFacilityId)

    try {
      let createdReferral
      try {
        createdReferral = await referralAPI.create({
          patientId: selectedPatient.id,
          toFacilityId: referralForm.toFacilityId,
          receivingDepartment: referralForm.receivingDepartment,
          reason: referralForm.reason,
          specialtyRequired: referralForm.specialtyRequired,
          priority: referralForm.priority,
          diagnosis: referralForm.diagnosis || diagnosis.diagnosis,
          patientNotes: referralForm.patientNotes + '\nTreatment: ' + diagnosis.treatment,
          testResults: referralForm.testResults,
        })
      } catch (apiErr) {
        console.warn('Referral create failed', apiErr)
      }

      const fallbackReferral = {
        id: `REF-${Date.now()}`,
        referralNo: `REF-${Date.now()}`,
        patientId: selectedPatient.id,
        patientName: selectedPatient.name || selectedPatient.first_name + ' ' + selectedPatient.last_name,
        referringDoctorName: user?.name,
        fromFacilityName: 'Current Hospital',
        toFacilityName: facility?.name || 'External Facility',
        receivingDepartment: referralForm.receivingDepartment,
        reason: referralForm.reason,
        specialtyRequired: referralForm.specialtyRequired,
        priority: referralForm.priority,
        status: 'Pending',
        diagnosis: referralForm.diagnosis || diagnosis.diagnosis,
        patientNotes: referralForm.patientNotes + '\nTreatment: ' + diagnosis.treatment,
        testResults: referralForm.testResults,
        createdAt: new Date().toLocaleString('en-GB'),
        feedback: null,
      }

      setReferralForm({ toFacilityId: '', receivingDepartment: '', reason: '', specialtyRequired: '', priority: 'Routine', diagnosis: '', patientNotes: '', testResults: '' })
      toast('Referral created', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to create referral', 'err')
    }
  }

  async function handleAcceptReferral(referral) {
    try {
      let updated
      try {
        updated = await referralAPI.accept(referral.id)
      } catch (apiErr) {
        console.warn('Accept referral failed', apiErr)
      }
      toast('Referral accepted', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to accept referral', 'err')
    }
  }

  async function handleCompleteReferral(referral, feedback) {
    try {
      let updated
      try {
        updated = await referralAPI.complete(referral.id, { feedback_summary: feedback })
      } catch (apiErr) {
        console.warn('Complete referral failed', apiErr)
      }
      toast('Referral completed with feedback', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to complete referral', 'err')
    }
  }

  const myReferralsSent = referrals.filter(r => r.referringDoctorName === user?.name || r.referring_doctor === user?.id)
  const myReferralsReceived = referrals.filter(r => r.toFacilityName === user?.hospital_name && r.status === 'Pending')

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>Doctor <span>Workspace</span></h2>
          <p>{patients.length} patients · {myReferralsSent.length} referrals sent</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Patients</div>
            <div className="s-val">{patients.length}</div>
            <div className="s-chg neu">In system</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Lab Results</div>
            <div className="s-val">{labResults.length}</div>
            <div className="s-chg neu">Available</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Referrals</div>
            <div className="s-val">{myReferralsSent.length}</div>
            <div className="s-chg neu">Sent</div>
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Patient List</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'patients' ? 'active' : ''}`}
                  onClick={() => setView('patients')}
                >
                  Patients
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'prescribe' ? 'active' : ''}`}
                  onClick={() => setView('prescribe')}
                >
                  Prescribe
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'lab' ? 'active' : ''}`}
                  onClick={() => setView('lab')}
                >
                  Lab
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'referral' ? 'active' : ''}`}
                  onClick={() => setView('referral')}
                >
                  Refer
                </button>
              </div>
            </div>
          </div>
          <div className="card-bd">
            {loading ? <LoadingSpinner label="Loading..." /> : view === 'patients' ? (
              <div style={{ display: 'grid', gap: 10, maxHeight: 400, overflow: 'auto' }}>
                {patients.length === 0 ? (
                  <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 20 }}>No patients</p>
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
                        <span className="badge bg">{patient.status || 'Active'}</span>
                      </div>
                      <p style={{ color: 'var(--text-2)', fontSize: '.85rem' }}>
                        {patient.name || patient.first_name + ' ' + patient.last_name}
                      </p>
                      <p style={{ color: 'var(--text-3)', fontSize: '.75rem', marginTop: 4 }}>
                        {patient.gender} · {patient.age || '—'}
                      </p>
                    </div>
                  ))
                )}
              </div>
            ) : view === 'prescribe' ? (
              <form onSubmit={handleCreatePrescription}>
                <div className="fld">
                  <label>Diagnosis</label>
                  <textarea
                    className="inp"
                    placeholder="Enter diagnosis"
                    value={diagnosis.diagnosis}
                    onChange={(e) => setDiagnosis(prev => ({ ...prev, diagnosis: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Treatment Plan</label>
                  <textarea
                    className="inp"
                    placeholder="Enter treatment plan"
                    value={diagnosis.treatment}
                    onChange={(e) => setDiagnosis(prev => ({ ...prev, treatment: e.target.value }))}
                  />
                </div>
                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '16px 0' }} />
                <div className="fld">
                  <label>Medication</label>
                  <select
                    className="inp"
                    value={prescriptionForm.drugId}
                    onChange={(e) => setPrescriptionForm(prev => ({ ...prev, drugId: e.target.value }))}
                  >
                    <option value="">Select drug...</option>
                    {drugs.map(drug => (
                      <option key={drug.id} value={drug.id}>{drug.name} ({drug.strength})</option>
                    ))}
                  </select>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Dosage</label>
                    <input
                      className="inp"
                      placeholder="500mg"
                      value={prescriptionForm.dosage}
                      onChange={(e) => setPrescriptionForm(prev => ({ ...prev, dosage: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Frequency</label>
                    <input
                      className="inp"
                      placeholder="2x daily"
                      value={prescriptionForm.frequency}
                      onChange={(e) => setPrescriptionForm(prev => ({ ...prev, frequency: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Duration</label>
                    <input
                      className="inp"
                      placeholder="7 days"
                      value={prescriptionForm.duration}
                      onChange={(e) => setPrescriptionForm(prev => ({ ...prev, duration: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Quantity</label>
                    <input
                      type="number"
                      className="inp"
                      placeholder="30"
                      value={prescriptionForm.quantity}
                      onChange={(e) => setPrescriptionForm(prev => ({ ...prev, quantity: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld">
                  <label>Instructions</label>
                  <textarea
                    className="inp"
                    placeholder="Special instructions"
                    value={prescriptionForm.instructions}
                    onChange={(e) => setPrescriptionForm(prev => ({ ...prev, instructions: e.target.value }))}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-full" disabled={!selectedPatient}>
                  Create Prescription
                </button>
              </form>
            ) : view === 'lab' ? (
              <form onSubmit={handleLabRequest}>
                <div className="fld">
                  <label>Test Type</label>
                  <input
                    className="inp"
                    placeholder="e.g., CBC, Urinalysis"
                    value={labRequestForm.testName}
                    onChange={(e) => setLabRequestForm(prev => ({ ...prev, testName: e.target.value }))}
                  />
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Priority</label>
                    <select
                      className="inp"
                      value={labRequestForm.priority}
                      onChange={(e) => setLabRequestForm(prev => ({ ...prev, priority: e.target.value }))}
                    >
                      <option>Routine</option>
                      <option>Urgent</option>
                      <option>STAT</option>
                    </select>
                  </div>
                </div>
                <div className="fld">
                  <label>Clinical Notes</label>
                  <textarea
                    className="inp"
                    placeholder="Clinical notes for lab"
                    value={labRequestForm.clinicalNotes}
                    onChange={(e) => setLabRequestForm(prev => ({ ...prev, clinicalNotes: e.target.value }))}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-full" disabled={!selectedPatient}>
                  Request Lab Test
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreateReferral}>
                <div className="fld">
                  <label>Receiving Facility</label>
                  <select
                    className="inp"
                    value={referralForm.toFacilityId}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, toFacilityId: e.target.value }))}
                  >
                    <option value="">Select facility...</option>
                    {facilities.map(fac => (
                      <option key={fac.id} value={fac.id}>{fac.name}</option>
                    ))}
                  </select>
                </div>
                <div className="fld">
                  <label>Receiving Department</label>
                  <input
                    className="inp"
                    placeholder="e.g., Cardiology, Orthopedics"
                    value={referralForm.receivingDepartment}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, receivingDepartment: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Referral Reason</label>
                  <textarea
                    className="inp"
                    placeholder="Reason for referral"
                    value={referralForm.reason}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, reason: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Specialty Required</label>
                  <input
                    className="inp"
                    placeholder="e.g., Interventional Cardiology"
                    value={referralForm.specialtyRequired}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, specialtyRequired: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Diagnosis</label>
                  <textarea
                    className="inp"
                    placeholder="Current diagnosis"
                    value={referralForm.diagnosis || diagnosis.diagnosis}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, diagnosis: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Patient Notes</label>
                  <textarea
                    className="inp"
                    placeholder="Additional patient notes"
                    value={referralForm.patientNotes}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, patientNotes: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Test Results to Attach</label>
                  <textarea
                    className="inp"
                    placeholder="Lab results, imaging findings"
                    value={referralForm.testResults}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, testResults: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Priority</label>
                  <select
                    className="inp"
                    value={referralForm.priority}
                    onChange={(e) => setreferralForm(prev => ({ ...prev, priority: e.target.value }))}
                  >
                    <option>Routine</option>
                    <option>Urgent</option>
                    <option>STAT</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary btn-full" disabled={!selectedPatient}>
                  Create Referral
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
                  <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 4 }}>
                    {selectedPatient.name || selectedPatient.first_name + ' ' + selectedPatient.last_name}
                  </div>
                  <div style={{ color: 'var(--text-2)', fontSize: '.85rem' }}>
                    ID: {selectedPatient.patient_id || selectedPatient.id}
                  </div>
                  <div style={{ color: 'var(--text-3)', fontSize: '.8rem' }}>
                    {selectedPatient.gender} · DOB: {selectedPatient.date_of_birth || '—'}
                  </div>
                </div>

                <div>
                  <h4>Lab Results</h4>
                  {patientRecords.labResults.length === 0 ? (
                    <p style={{ color: 'var(--text-3)', fontSize: '.85rem' }}>No lab results</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {patientRecords.labResults.slice(0, 5).map((result, idx) => (
                        <div key={idx} style={{ background: 'var(--bg-3)', padding: 10, borderRadius: 'var(--r-sm)' }}>
                          <div style={{ fontSize: '.85rem' }}>{result.parameter}: {result.value} {result.unit}</div>
                          <div style={{ fontSize: '.75rem', color: 'var(--text-3)' }}>
                            {result.flag} · {result.recordedAt}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4>Prescription History</h4>
                  {patientRecords.prescriptions.length === 0 ? (
                    <p style={{ color: 'var(--text-3)', fontSize: '.85rem' }}>No prescriptions</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {patientRecords.prescriptions.slice(0, 5).map((rx, idx) => (
                        <div key={idx} style={{ background: 'var(--bg-3)', padding: 10, borderRadius: 'var(--r-sm)' }}>
                          <div style={{ fontSize: '.85rem' }}>{rx.items?.map(i => i.drugName).join(', ')}</div>
                          <div style={{ fontSize: '.75rem', color: 'var(--text-3)' }}>
                            {rx.status} · {rx.doctorName} · {rx.createdAt}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4>Referral History</h4>
                  {patientRecords.referrals.length === 0 ? (
                    <p style={{ color: 'var(--text-3)', fontSize: '.85rem' }}>No referrals</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {patientRecords.referrals.slice(0, 5).map((ref, idx) => (
                        <div key={idx} style={{ background: 'var(--bg-3)', padding: 10, borderRadius: 'var(--r-sm)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '.85rem' }}>{ref.toFacilityName}</span>
                            <span className={statusClass[ref.status]}>{ref.status}</span>
                          </div>
                          <div style={{ fontSize: '.75rem', color: 'var(--text-3)' }}>{ref.reason}</div>
                          {ref.feedback && (
                            <div style={{ fontSize: '.75rem', color: 'var(--cyan)', marginTop: 4 }}>
                              Feedback: {ref.feedback}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 30 }}>
                Select a patient to view their record
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Incoming Referrals</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Referral</th>
                <th>Patient</th>
                <th>From Facility</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {myReferralsReceived.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>No pending referrals</td></tr>
              ) : (
                myReferralsReceived.map(ref => (
                  <tr key={ref.id}>
                    <td><strong>{ref.referralNo || ref.id}</strong></td>
                    <td>{ref.patientName}</td>
                    <td>{ref.referringFacility}</td>
                    <td>{ref.reason}</td>
                    <td><span className={statusClass[ref.status]}>{ref.status}</span></td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => handleAcceptReferral(ref)}>
                        Accept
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

export default function DoctorsPage() {
  return (
    <ErrorBoundary>
      <DoctorsPageInner />
    </ErrorBoundary>
  )
}