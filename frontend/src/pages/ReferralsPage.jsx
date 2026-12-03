import { useEffect, useState } from 'react'

import { useApp } from '../context/AppContext'
import { referralAPI, facilityAPI } from '../services/api'
import ReferralTrackingWidget from '../components/common/ReferralTrackingWidget'
import {
  FACILITIES,
  LAB_RESULTS,
  MEDICAL_RECORDS,
  PATS,
  REFERRALS,
} from '../utils/mockData'

const createEmptyReferral = () => ({
  patientId: '',
  fromFacilityId: '',
  toFacilityId: '',
  linkedRecordId: '',
  reason: '',
  specialtyRequired: '',
  diagnosis: '',
  patientNotes: '',
  testResults: '',
  priority: 'Routine',
  supportingDocuments: '',
})

const createEmptyLinkForm = () => ({
  referralId: '',
  linkedRecordId: '',
})

const createEmptyFeedback = () => ({
  referralId: '',
  outcome: '',
  notes: '',
  facilityCode: '',
  feedbackSummary: '',
  markComplete: true,
})

const matchesUser = (value = '', userName = '') => {
  const normalizedValue = value.toLowerCase()
  const normalizedUser = userName.toLowerCase().trim()

  if (!normalizedUser) return false
  if (normalizedValue.includes(normalizedUser)) return true

  return normalizedUser
    .split(/\s+/)
    .filter((token) => token.length > 2)
    .some((token) => normalizedValue.includes(token))
}

const badgeByStatus = {
  Pending: 'badge ba',
  Accepted: 'badge bc',
  Completed: 'badge bg',
  Cancelled: 'badge br',
  Rejected: 'badge br',
}

export default function ReferralsPage() {
  const { user, toast } = useApp()
  const [referrals, setReferrals] = useState(REFERRALS)
  const [facilities, setFacilities] = useState(FACILITIES)
  const [patients] = useState(PATS)
  const [records] = useState(MEDICAL_RECORDS)
  const [labResults] = useState(LAB_RESULTS)
  const [referralForm, setReferralForm] = useState(createEmptyReferral())
  const [linkForm, setLinkForm] = useState(createEmptyLinkForm())
  const [feedbackForm, setFeedbackForm] = useState(createEmptyFeedback())
  const [loading, setLoading] = useState(false)

  const canCreateReferral = user?.role === 'Doctor' || user?.role === 'Administrator'
  const canLinkRecords =
    user?.role === 'Health Records Officer' || user?.role === 'Administrator'
  const canRespond = user?.role === 'Doctor' || user?.role === 'Administrator'

  useEffect(() => {
    loadReferralData()
  }, [])

  async function loadReferralData() {
    try {
      setLoading(true)
      const [referralData, facilityData] = await Promise.all([
        referralAPI.list(),
        facilityAPI.list(),
      ])
      setReferrals(Array.isArray(referralData) && referralData.length ? referralData : REFERRALS)
      setFacilities(Array.isArray(facilityData) && facilityData.length ? facilityData : FACILITIES)
    } catch (err) {
      setReferrals(REFERRALS)
      setFacilities(FACILITIES)
      toast('Referral backend unavailable, using local data', 'warn')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const visibleReferrals =
    user?.role === 'Patient'
      ? referrals.filter((item) => matchesUser(item.patientName, user?.name || ''))
      : referrals

  const selectedPatientRecords = records.filter(
    (record) => record.patientId === referralForm.patientId,
  )
  const selectedPatientResults = labResults.filter(
    (result) => result.patientId === referralForm.patientId,
  )

  function handleLinkedRecordSelection(recordId) {
    const linkedRecord = records.find((record) => String(record.id) === String(recordId))
    setReferralForm((prev) => ({
      ...prev,
      linkedRecordId: recordId,
      diagnosis: prev.diagnosis || linkedRecord?.diagnosis || '',
      patientNotes: prev.patientNotes || linkedRecord?.notes || '',
    }))
  }

  function useLatestLabSummary() {
    if (!selectedPatientResults.length) {
      toast('No lab result available for this patient yet', 'warn')
      return
    }

    const latestResult = selectedPatientResults[0]
    setReferralForm((prev) => ({
      ...prev,
      testResults:
        `${latestResult.parameter}: ${latestResult.value} ${latestResult.unit || ''}` +
        `${latestResult.referenceRange ? ` (Ref ${latestResult.referenceRange})` : ''}`,
    }))
  }

  async function handleCreateReferral(e) {
    e.preventDefault()

    if (!referralForm.patientId || !referralForm.toFacilityId || !referralForm.reason) {
      toast('Patient, receiving facility, and referral reason are required', 'err')
      return
    }

    const patient = patients.find((item) => item.id === referralForm.patientId)
    const fromFacility = facilities.find((item) => item.id === referralForm.fromFacilityId)
    const toFacility = facilities.find((item) => item.id === referralForm.toFacilityId)

    try {
      let createdReferral
      try {
        createdReferral = await referralAPI.create({
          ...referralForm,
          supportingDocuments: String(referralForm.supportingDocuments || '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
        })
      } catch (apiErr) {
        console.warn('Referral create failed, using local mode', apiErr)
      }

      const fallbackReferral = {
        id: `REF-${Date.now()}`,
        referralNo: `REF-${Date.now()}`,
        patientId: referralForm.patientId,
        patientName: patient?.name || 'Unknown patient',
        createdByName: `Dr. ${user?.name || 'Referring clinician'}`,
        receivedByName: null,
        fromFacilityId: fromFacility?.id || '',
        fromFacilityName: fromFacility?.name || 'Current facility',
        toFacilityId: toFacility?.id || '',
        toFacilityName: toFacility?.name || 'Receiving facility',
        linkedRecordId: referralForm.linkedRecordId || null,
        reason: referralForm.reason,
        specialtyRequired: referralForm.specialtyRequired,
        diagnosis: referralForm.diagnosis,
        patientNotes: referralForm.patientNotes,
        testResults: referralForm.testResults,
        supportingDocuments: String(referralForm.supportingDocuments || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        status: 'Pending',
        priority: referralForm.priority,
        feedbackSummary: '',
        requestedAt: new Date().toLocaleString('en-GB'),
        acceptedAt: null,
        completedAt: null,
        feedbacks: [],
      }

      setReferrals((prev) => [createdReferral || fallbackReferral, ...prev])
      setReferralForm(createEmptyReferral())
      toast('Referral created', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to create referral', 'err')
      console.error(err)
    }
  }

  async function handleLinkRecord(e) {
    e.preventDefault()

    if (!linkForm.referralId || !linkForm.linkedRecordId) {
      toast('Referral and medical record are required', 'err')
      return
    }

    try {
      let updatedReferral
      try {
        updatedReferral = await referralAPI.update(linkForm.referralId, {
          linkedRecordId: linkForm.linkedRecordId,
        })
      } catch (apiErr) {
        console.warn('Referral link update failed, using local mode', apiErr)
      }

      setReferrals((prev) =>
        prev.map((item) =>
          item.id === linkForm.referralId
            ? updatedReferral || { ...item, linkedRecordId: Number(linkForm.linkedRecordId) }
            : item,
        ),
      )
      setLinkForm(createEmptyLinkForm())
      toast('Referral linked to record', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to link medical record', 'err')
      console.error(err)
    }
  }

  async function handleAcceptReferral(referral) {
    try {
      let updatedReferral
      try {
        updatedReferral = await referralAPI.accept(referral.id)
      } catch (apiErr) {
        console.warn('Referral accept failed, using local mode', apiErr)
      }

      setReferrals((prev) =>
        prev.map((item) =>
          item.id === referral.id
            ? updatedReferral || {
                ...item,
                status: 'Accepted',
                receivedByName: `Dr. ${user?.name || 'Receiving clinician'}`,
                acceptedAt: new Date().toLocaleString('en-GB'),
              }
            : item,
        ),
      )
      toast('Referral accepted', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to accept referral', 'err')
      console.error(err)
    }
  }

  async function handleSubmitFeedback(e) {
    e.preventDefault()

    if (!feedbackForm.referralId || !feedbackForm.outcome || !feedbackForm.notes) {
      toast('Referral, outcome, and feedback notes are required', 'err')
      return
    }

    try {
      let updatedReferral
      try {
        updatedReferral = await referralAPI.addFeedback(feedbackForm.referralId, {
          facility_code: feedbackForm.facilityCode || undefined,
          outcome: feedbackForm.outcome,
          notes: feedbackForm.notes,
        })

        if (feedbackForm.markComplete) {
          updatedReferral = await referralAPI.complete(feedbackForm.referralId, {
            feedback_summary: feedbackForm.feedbackSummary || feedbackForm.notes,
          })
        }
      } catch (apiErr) {
        console.warn('Referral feedback failed, using local mode', apiErr)
      }

      setReferrals((prev) =>
        prev.map((item) => {
          if (item.id !== feedbackForm.referralId) return item

          if (updatedReferral) return updatedReferral

          const feedbackEntry = {
            id: Date.now(),
            authorName: `Dr. ${user?.name || 'Receiving clinician'}`,
            facilityName:
              facilities.find((facility) => facility.id === feedbackForm.facilityCode)?.name || 'Receiving facility',
            outcome: feedbackForm.outcome,
            notes: feedbackForm.notes,
            createdAt: new Date().toLocaleString('en-GB'),
          }

          return {
            ...item,
            status: feedbackForm.markComplete ? 'Completed' : item.status,
            completedAt: feedbackForm.markComplete ? new Date().toLocaleString('en-GB') : item.completedAt,
            feedbackSummary: feedbackForm.feedbackSummary || feedbackForm.notes,
            feedbacks: [feedbackEntry, ...(item.feedbacks || [])],
          }
        }),
      )
      setFeedbackForm(createEmptyFeedback())
      toast('Referral feedback sent', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to send feedback', 'err')
      console.error(err)
    }
  }

  const pendingCount = visibleReferrals.filter((item) => item.status === 'Pending').length
  const acceptedCount = visibleReferrals.filter((item) => item.status === 'Accepted').length
  const completedCount = visibleReferrals.filter((item) => item.status === 'Completed').length

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Referral <span>Workflow</span>
          </h2>
          <p>Create, track, accept, and close referral loops across facilities</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Pending</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{pendingCount}</div>
            <div className="s-chg neu">Awaiting receiving facility review</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Accepted</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{acceptedCount}</div>
            <div className="s-chg neu">Patient can proceed to referred facility</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Completed</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{completedCount}</div>
            <div className="s-chg neu">Feedback loop closed to the referring team</div>
          </div>
        </div>
      </div>

      <ReferralTrackingWidget referrals={visibleReferrals} />

      <div className="g2">
        {(canCreateReferral || canLinkRecords) && (
          <div className="card">
            <div className="card-hd">
              <h3>{canCreateReferral ? 'Create Referral' : 'Link Record to Referral'}</h3>
            </div>
            <div className="card-bd">
              {canCreateReferral ? (
                <form onSubmit={handleCreateReferral}>
                  <div className="fld-row">
                    <div className="fld">
                      <label>Patient</label>
                      <select
                        className="inp"
                        value={referralForm.patientId}
                        onChange={(e) =>
                          setReferralForm((prev) => ({ ...prev, patientId: e.target.value }))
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
                      <label>Priority</label>
                      <select
                        className="inp"
                        value={referralForm.priority}
                        onChange={(e) =>
                          setReferralForm((prev) => ({ ...prev, priority: e.target.value }))
                        }
                      >
                        <option>Routine</option>
                        <option>Urgent</option>
                        <option>Emergency</option>
                      </select>
                    </div>
                  </div>
                  <div className="fld-row">
                    <div className="fld">
                      <label>From Facility</label>
                      <select
                        className="inp"
                        value={referralForm.fromFacilityId}
                        onChange={(e) =>
                          setReferralForm((prev) => ({
                            ...prev,
                            fromFacilityId: e.target.value,
                          }))
                        }
                      >
                        <option value="">Select facility…</option>
                        {facilities.map((facility) => (
                          <option key={facility.id} value={facility.id}>
                            {facility.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="fld">
                      <label>Receiving Facility</label>
                      <select
                        className="inp"
                        value={referralForm.toFacilityId}
                        onChange={(e) =>
                          setReferralForm((prev) => ({ ...prev, toFacilityId: e.target.value }))
                        }
                      >
                        <option value="">Select facility…</option>
                        {facilities.map((facility) => (
                          <option key={facility.id} value={facility.id}>
                            {facility.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="fld-row">
                    <div className="fld">
                      <label>Specialty Required</label>
                      <input
                        className="inp"
                        value={referralForm.specialtyRequired}
                        onChange={(e) =>
                          setReferralForm((prev) => ({
                            ...prev,
                            specialtyRequired: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="fld">
                      <label>Linked Medical Record</label>
                      <select
                        className="inp"
                        value={referralForm.linkedRecordId}
                        onChange={(e) => handleLinkedRecordSelection(e.target.value)}
                      >
                        <option value="">Select record…</option>
                        {selectedPatientRecords.map((record) => (
                          <option key={record.id} value={record.id}>
                            #{record.id} · {record.diagnosis}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="fld">
                    <label>Referral Reason</label>
                    <textarea
                      className="inp"
                      value={referralForm.reason}
                      onChange={(e) =>
                        setReferralForm((prev) => ({ ...prev, reason: e.target.value }))
                      }
                    />
                  </div>
                  <div className="fld">
                    <label>Diagnosis</label>
                    <textarea
                      className="inp"
                      value={referralForm.diagnosis}
                      onChange={(e) =>
                        setReferralForm((prev) => ({ ...prev, diagnosis: e.target.value }))
                      }
                    />
                  </div>
                  <div className="fld">
                    <label>Patient Notes</label>
                    <textarea
                      className="inp"
                      value={referralForm.patientNotes}
                      onChange={(e) =>
                        setReferralForm((prev) => ({
                          ...prev,
                          patientNotes: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="fld">
                    <label>Test Results Summary</label>
                    <textarea
                      className="inp"
                      value={referralForm.testResults}
                      onChange={(e) =>
                        setReferralForm((prev) => ({ ...prev, testResults: e.target.value }))
                      }
                    />
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={useLatestLabSummary}
                      >
                        Use Latest Lab Result
                      </button>
                    </div>
                  </div>
                  <div className="fld">
                    <label>Supporting Documents</label>
                    <input
                      className="inp"
                      placeholder="Comma-separated labels"
                      value={referralForm.supportingDocuments}
                      onChange={(e) =>
                        setReferralForm((prev) => ({
                          ...prev,
                          supportingDocuments: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Send Referral
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLinkRecord}>
                  <div className="fld">
                    <label>Referral</label>
                    <select
                      className="inp"
                      value={linkForm.referralId}
                      onChange={(e) =>
                        setLinkForm((prev) => ({ ...prev, referralId: e.target.value }))
                      }
                    >
                      <option value="">Select referral…</option>
                      {referrals.map((referral) => (
                        <option key={referral.id} value={referral.id}>
                          {referral.referralNo || referral.id} · {referral.patientName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="fld">
                    <label>Medical Record</label>
                    <select
                      className="inp"
                      value={linkForm.linkedRecordId}
                      onChange={(e) =>
                        setLinkForm((prev) => ({
                          ...prev,
                          linkedRecordId: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select record…</option>
                      {records.map((record) => (
                        <option key={record.id} value={record.id}>
                          #{record.id} · {record.patientName} · {record.diagnosis}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Link Record
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-hd">
            <h3>{canRespond ? 'Receiving Facility Feedback' : 'Referral Updates'}</h3>
          </div>
          <div className="card-bd">
            {canRespond ? (
              <form onSubmit={handleSubmitFeedback}>
                <div className="fld">
                  <label>Referral</label>
                  <select
                    className="inp"
                    value={feedbackForm.referralId}
                    onChange={(e) =>
                      setFeedbackForm((prev) => ({ ...prev, referralId: e.target.value }))
                    }
                  >
                    <option value="">Select referral…</option>
                    {referrals.map((referral) => (
                      <option key={referral.id} value={referral.id}>
                        {referral.referralNo || referral.id} · {referral.patientName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Facility</label>
                    <select
                      className="inp"
                      value={feedbackForm.facilityCode}
                      onChange={(e) =>
                        setFeedbackForm((prev) => ({ ...prev, facilityCode: e.target.value }))
                      }
                    >
                      <option value="">Select facility…</option>
                      {facilities.map((facility) => (
                        <option key={facility.id} value={facility.id}>
                          {facility.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="fld">
                    <label>Outcome</label>
                    <input
                      className="inp"
                      value={feedbackForm.outcome}
                      onChange={(e) =>
                        setFeedbackForm((prev) => ({ ...prev, outcome: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="fld">
                  <label>Feedback Notes</label>
                  <textarea
                    className="inp"
                    value={feedbackForm.notes}
                    onChange={(e) =>
                      setFeedbackForm((prev) => ({ ...prev, notes: e.target.value }))
                    }
                  />
                </div>
                <div className="fld">
                  <label>Summary for Referring Doctor</label>
                  <textarea
                    className="inp"
                    value={feedbackForm.feedbackSummary}
                    onChange={(e) =>
                      setFeedbackForm((prev) => ({
                        ...prev,
                        feedbackSummary: e.target.value,
                      }))
                    }
                  />
                </div>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
                  <input
                    type="checkbox"
                    checked={feedbackForm.markComplete}
                    onChange={(e) =>
                      setFeedbackForm((prev) => ({
                        ...prev,
                        markComplete: e.target.checked,
                      }))
                    }
                  />
                  <span>Mark referral completed after sending feedback</span>
                </label>
                <button type="submit" className="btn btn-primary">
                  Send Feedback
                </button>
              </form>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {visibleReferrals.slice(0, 4).map((referral) => (
                  <div
                    key={referral.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-sm)',
                      padding: 12,
                      background: 'var(--bg-3)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong>{referral.patientName}</strong>
                      <span className={badgeByStatus[referral.status] || 'badge bn'}>
                        {referral.status}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-2)', marginTop: 6 }}>
                      {referral.fromFacilityName} to {referral.toFacilityName}
                    </p>
                    <p style={{ color: 'var(--text-3)', marginTop: 6 }}>
                      {referral.feedbackSummary || 'Waiting for receiving facility feedback.'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Referral Register</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Referral</th>
                <th>Patient</th>
                <th>From</th>
                <th>To</th>
                <th>Status</th>
                <th>Feedback</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 20 }}>
                    Loading referrals…
                  </td>
                </tr>
              ) : visibleReferrals.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 20 }}>
                    No referrals available
                  </td>
                </tr>
              ) : (
                visibleReferrals.map((referral) => (
                  <tr key={referral.id}>
                    <td>
                      <strong>{referral.referralNo || referral.id}</strong>
                    </td>
                    <td>{referral.patientName}</td>
                    <td>{referral.fromFacilityName || '—'}</td>
                    <td>{referral.toFacilityName || '—'}</td>
                    <td>
                      <span className={badgeByStatus[referral.status] || 'badge bn'}>
                        {referral.status}
                      </span>
                    </td>
                    <td>{referral.feedbackSummary || referral.feedbacks?.[0]?.outcome || '—'}</td>
                    <td>
                      {canRespond && referral.status === 'Pending' ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleAcceptReferral(referral)}
                        >
                          Accept
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-3)' }}>
                          {referral.receivedByName || 'Tracking'}
                        </span>
                      )}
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
