import { useEffect, useState } from 'react'

import { useApp } from '../context/AppContext'
import { medicalRecordAPI, patientAPI } from '../services/api'
import {
  MEDICAL_RECORDS,
  PATIENT_DOCUMENTS,
  PATS,
} from '../utils/mockData'

const createEmptyRecord = () => ({
  patientId: '',
  chiefComplaint: '',
  history: '',
  examination: '',
  diagnosis: '',
  treatmentPlan: '',
  notes: '',
})

const createEmptyDocument = () => ({
  patientId: '',
  type: 'Clinical Note',
  title: '',
})

const matchesUser = (value = '', userName = '') => {
  const normalizedValue = value.toLowerCase()
  const normalizedUserName = userName.toLowerCase().trim()

  if (!normalizedUserName) return false
  if (normalizedValue.includes(normalizedUserName)) return true

  return normalizedUserName
    .split(/\s+/)
    .filter((token) => token.length > 2)
    .some((token) => normalizedValue.includes(token))
}

const statusBadgeClass = {
  Active: 'badge bg',
  Stable: 'badge bg',
  Critical: 'badge br',
}

export default function MedicalRecordsPage() {
  const { user, toast } = useApp()
  const [records, setRecords] = useState(MEDICAL_RECORDS)
  const [patients, setPatients] = useState(PATS)
  const [documents, setDocuments] = useState(PATIENT_DOCUMENTS)
  const [recordForm, setRecordForm] = useState(createEmptyRecord())
  const [documentForm, setDocumentForm] = useState(createEmptyDocument())
  const [loading, setLoading] = useState(false)

  const canCreateRecord = user?.role === 'Doctor' || user?.role === 'Administrator'
  const canManageDocuments =
    user?.role === 'Health Records Officer' || user?.role === 'Administrator'

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [recordData, patientData] = await Promise.all([
        medicalRecordAPI.list(),
        patientAPI.list(),
      ])
      setRecords(Array.isArray(recordData) && recordData.length ? recordData : MEDICAL_RECORDS)
      setPatients(Array.isArray(patientData) && patientData.length ? patientData : PATS)
    } catch (err) {
      setRecords(MEDICAL_RECORDS)
      setPatients(PATS)
      toast('Medical records backend unavailable, using local data', 'warn')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const visibleRecords =
    user?.role === 'Patient'
      ? records.filter((record) => matchesUser(record.patientName, user?.name || ''))
      : records

  const visiblePatientIds = [...new Set(visibleRecords.map((record) => record.patientId))]
  const visibleDocuments =
    user?.role === 'Patient'
      ? documents.filter((doc) => visiblePatientIds.includes(doc.patientId))
      : documents

  async function handleCreateRecord(e) {
    e.preventDefault()

    if (!recordForm.patientId || !recordForm.chiefComplaint || !recordForm.diagnosis) {
      toast('Patient, chief complaint, and diagnosis are required', 'err')
      return
    }

    const selectedPatient = patients.find((patient) => patient.id === recordForm.patientId)

    try {
      let createdRecord
      try {
        createdRecord = await medicalRecordAPI.create(recordForm)
      } catch (apiErr) {
        console.warn('Medical record create failed, using local mode', apiErr)
      }

      const fallbackRecord = {
        id: Date.now(),
        patientId: recordForm.patientId,
        patientName: selectedPatient?.name || 'Unknown patient',
        doctorName: `Dr. ${user?.name || 'On-call clinician'}`,
        visitDate: new Date().toISOString(),
        chiefComplaint: recordForm.chiefComplaint,
        history: recordForm.history,
        examination: recordForm.examination,
        diagnosis: recordForm.diagnosis,
        treatmentPlan: recordForm.treatmentPlan,
        notes: recordForm.notes,
      }

      setRecords((prev) => [createdRecord || fallbackRecord, ...prev])
      setRecordForm(createEmptyRecord())
      toast('Medical record saved', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to save medical record', 'err')
      console.error(err)
    }
  }

  function handleUploadDocument(e) {
    e.preventDefault()

    if (!documentForm.patientId || !documentForm.title.trim()) {
      toast('Patient and document title are required', 'err')
      return
    }

    const selectedPatient = patients.find((patient) => patient.id === documentForm.patientId)
    const newDocument = {
      id: `DOC-${Date.now()}`,
      patientId: documentForm.patientId,
      patientName: selectedPatient?.name || 'Unknown patient',
      type: documentForm.type,
      title: documentForm.title.trim(),
      uploadedBy: user?.name || 'Records desk',
      uploadedAt: new Date().toLocaleString('en-GB'),
    }

    setDocuments((prev) => [newDocument, ...prev])
    setDocumentForm(createEmptyDocument())
    toast('Document registered locally', 'ok')
  }

  const recordCount = visibleRecords.length
  const criticalCount = visibleRecords.filter((record) =>
    ['Critical', 'unstable', 'urgent'].some((token) =>
      String(record.diagnosis || record.chiefComplaint || '')
        .toLowerCase()
        .includes(token.toLowerCase()),
    ),
  ).length

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Medical <span>Records</span>
          </h2>
          <p>
            {recordCount} records
            {user?.role === 'Patient' ? ' in your chart' : ' available'}
          </p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Records Loaded</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{recordCount}</div>
            <div className="s-chg neu">
              Latest update:{' '}
              {visibleRecords[0]?.visitDate || visibleRecords[0]?.visit_date || 'No entries yet'}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Documents Linked</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{visibleDocuments.length}</div>
            <div className="s-chg neu">Supports referrals and patient history retrieval</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">High Attention Cases</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{criticalCount}</div>
            <div className="s-chg neu">Use referral workflows for specialist escalation</div>
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>
              {canCreateRecord
                ? 'New Clinical Entry'
                : canManageDocuments
                  ? 'Records Desk Notes'
                  : 'Record Snapshot'}
            </h3>
          </div>
          <div className="card-bd">
            {canCreateRecord ? (
              <form onSubmit={handleCreateRecord}>
                <div className="fld">
                  <label>Patient</label>
                  <select
                    className="inp"
                    value={recordForm.patientId}
                    onChange={(e) =>
                      setRecordForm((prev) => ({ ...prev, patientId: e.target.value }))
                    }
                  >
                    <option value="">Select patient…</option>
                    {patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.name} ({patient.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fld">
                  <label>Chief Complaint</label>
                  <textarea
                    className="inp"
                    value={recordForm.chiefComplaint}
                    onChange={(e) =>
                      setRecordForm((prev) => ({
                        ...prev,
                        chiefComplaint: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>History</label>
                    <textarea
                      className="inp"
                      value={recordForm.history}
                      onChange={(e) =>
                        setRecordForm((prev) => ({ ...prev, history: e.target.value }))
                      }
                    />
                  </div>
                  <div className="fld">
                    <label>Examination</label>
                    <textarea
                      className="inp"
                      value={recordForm.examination}
                      onChange={(e) =>
                        setRecordForm((prev) => ({
                          ...prev,
                          examination: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="fld">
                  <label>Diagnosis</label>
                  <textarea
                    className="inp"
                    value={recordForm.diagnosis}
                    onChange={(e) =>
                      setRecordForm((prev) => ({ ...prev, diagnosis: e.target.value }))
                    }
                  />
                </div>
                <div className="fld">
                  <label>Treatment Plan</label>
                  <textarea
                    className="inp"
                    value={recordForm.treatmentPlan}
                    onChange={(e) =>
                      setRecordForm((prev) => ({
                        ...prev,
                        treatmentPlan: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="fld">
                  <label>Additional Notes</label>
                  <textarea
                    className="inp"
                    value={recordForm.notes}
                    onChange={(e) =>
                      setRecordForm((prev) => ({ ...prev, notes: e.target.value }))
                    }
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Save Record
                </button>
              </form>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {visibleRecords.slice(0, 3).map((record) => (
                  <div
                    key={record.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-sm)',
                      padding: 12,
                      background: 'var(--bg-3)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong>{record.patientName}</strong>
                      <span className={statusBadgeClass.Active}>Clinical Entry</span>
                    </div>
                    <p style={{ color: 'var(--text-2)', marginTop: 8 }}>
                      <strong>Diagnosis:</strong> {record.diagnosis}
                    </p>
                    <p style={{ color: 'var(--text-3)', marginTop: 6 }}>
                      {record.doctorName} · {record.visitDate}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>
              {canManageDocuments ? 'Patient Documents' : 'History Support Files'}
            </h3>
          </div>
          <div className="card-bd">
            {canManageDocuments && (
              <form onSubmit={handleUploadDocument} style={{ marginBottom: 18 }}>
                <div className="fld-row">
                  <div className="fld">
                    <label>Patient</label>
                    <select
                      className="inp"
                      value={documentForm.patientId}
                      onChange={(e) =>
                        setDocumentForm((prev) => ({
                          ...prev,
                          patientId: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select patient…</option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="fld">
                    <label>Document Type</label>
                    <select
                      className="inp"
                      value={documentForm.type}
                      onChange={(e) =>
                        setDocumentForm((prev) => ({ ...prev, type: e.target.value }))
                      }
                    >
                      <option>Clinical Note</option>
                      <option>Insurance</option>
                      <option>Referral</option>
                      <option>Imaging</option>
                    </select>
                  </div>
                </div>
                <div className="fld">
                  <label>Document Title</label>
                  <input
                    className="inp"
                    value={documentForm.title}
                    onChange={(e) =>
                      setDocumentForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                  />
                </div>
                <button type="submit" className="btn btn-ghost">
                  Register Document
                </button>
              </form>
            )}

            <div style={{ display: 'grid', gap: 12 }}>
              {visibleDocuments.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-sm)',
                    padding: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{doc.title}</strong>
                    <span className="badge ba">{doc.type}</span>
                  </div>
                  <p style={{ color: 'var(--text-2)', marginTop: 6 }}>{doc.patientName}</p>
                  <p style={{ color: 'var(--text-3)', marginTop: 6 }}>
                    Uploaded by {doc.uploadedBy} on {doc.uploadedAt}
                  </p>
                </div>
              ))}
              {visibleDocuments.length === 0 && (
                <p style={{ color: 'var(--text-3)' }}>
                  No supporting documents have been linked yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>{user?.role === 'Patient' ? 'My Clinical Timeline' : 'Clinical Register'}</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Visit</th>
                <th>Doctor</th>
                <th>Diagnosis</th>
                <th>Plan</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: 20 }}>
                    Loading medical records…
                  </td>
                </tr>
              ) : visibleRecords.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: 20 }}>
                    No medical records found
                  </td>
                </tr>
              ) : (
                visibleRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.patientName}</strong>
                    </td>
                    <td>{record.visitDate}</td>
                    <td>{record.doctorName}</td>
                    <td>{record.diagnosis}</td>
                    <td>{record.treatmentPlan || '—'}</td>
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
