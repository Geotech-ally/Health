import { useEffect, useState } from 'react'

import { useApp } from '../context/AppContext'
import { labRequestAPI, labResultAPI } from '../services/api'
import { LAB_REQUESTS, LAB_RESULTS, PATS } from '../utils/mockData'

const createEmptyRequest = () => ({
  patientId: '',
  testName: '',
  priority: 'Routine',
  clinicalNotes: '',
})

const createEmptyResult = () => ({
  labRequestId: '',
  parameter: '',
  value: '',
  unit: '',
  referenceRange: '',
  flag: 'normal',
  notes: '',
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
  Processing: 'badge bc',
  Completed: 'badge bg',
  Cancelled: 'badge br',
}

const badgeByFlag = {
  normal: 'badge bg',
  low: 'badge ba',
  high: 'badge br',
  critical: 'badge br',
}

export default function LabPage({ defaultView = 'requests' }) {
  const { user, toast } = useApp()
  const [requests, setRequests] = useState(LAB_REQUESTS)
  const [results, setResults] = useState(LAB_RESULTS)
  const [patients, setPatients] = useState(PATS)
  const [requestForm, setRequestForm] = useState(createEmptyRequest())
  const [resultForm, setResultForm] = useState(createEmptyResult())
  const [loading, setLoading] = useState(false)

  const canRequestLabs = user?.role === 'Doctor' || user?.role === 'Administrator'
  const canUploadResults =
    user?.role === 'Lab Technician' || user?.role === 'Administrator'

  useEffect(() => {
    loadLabData()
  }, [])

  async function loadLabData() {
    try {
      setLoading(true)
      const [requestData, resultData] = await Promise.all([
        labRequestAPI.list(),
        labResultAPI.list(),
      ])
      setRequests(Array.isArray(requestData) && requestData.length ? requestData : LAB_REQUESTS)
      setResults(Array.isArray(resultData) && resultData.length ? resultData : LAB_RESULTS)
    } catch (err) {
      setRequests(LAB_REQUESTS)
      setResults(LAB_RESULTS)
      toast('Lab backend unavailable, using local data', 'warn')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const visibleRequests =
    user?.role === 'Patient'
      ? requests.filter((request) => matchesUser(request.patientName, user?.name || ''))
      : requests

  const visibleResults =
    user?.role === 'Patient'
      ? results.filter((result) => matchesUser(result.patientName, user?.name || ''))
      : results

  async function handleCreateRequest(e) {
    e.preventDefault()

    if (!requestForm.patientId || !requestForm.testName.trim()) {
      toast('Patient and test name are required', 'err')
      return
    }

    const patient = patients.find((item) => item.id === requestForm.patientId)

    try {
      let createdRequest
      try {
        createdRequest = await labRequestAPI.create(requestForm)
      } catch (apiErr) {
        console.warn('Lab request create failed, using local mode', apiErr)
      }

      const fallbackRequest = {
        id: `LAB-${Date.now()}`,
        labNo: `LAB-${Date.now()}`,
        patientId: requestForm.patientId,
        patientName: patient?.name || 'Unknown patient',
        orderedBy: `Dr. ${user?.name || 'On-call clinician'}`,
        testName: requestForm.testName,
        priority: requestForm.priority,
        status: 'Pending',
        clinicalNotes: requestForm.clinicalNotes,
        createdAt: new Date().toLocaleString('en-GB'),
      }

      setRequests((prev) => [createdRequest || fallbackRequest, ...prev])
      setRequestForm(createEmptyRequest())
      toast('Lab request submitted', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to submit lab request', 'err')
      console.error(err)
    }
  }

  async function handleCreateResult(e) {
    e.preventDefault()

    if (!resultForm.labRequestId || !resultForm.parameter || !resultForm.value) {
      toast('Lab request, parameter, and value are required', 'err')
      return
    }

    const request = requests.find(
      (item) => item.id === resultForm.labRequestId || item.labNo === resultForm.labRequestId,
    )

    try {
      let createdResult
      try {
        createdResult = await labResultAPI.create(resultForm)
      } catch (apiErr) {
        console.warn('Lab result create failed, using local mode', apiErr)
      }

      const fallbackResult = {
        id: Date.now(),
        labRequestId: request?.id || resultForm.labRequestId,
        labRequestNo: request?.labNo || resultForm.labRequestId,
        patientId: request?.patientId,
        patientName: request?.patientName || 'Unknown patient',
        technicianName: user?.name || 'Lab team',
        parameter: resultForm.parameter,
        value: resultForm.value,
        unit: resultForm.unit,
        referenceRange: resultForm.referenceRange,
        flag: resultForm.flag,
        notes: resultForm.notes,
        recordedAt: new Date().toLocaleString('en-GB'),
      }

      setResults((prev) => [createdResult || fallbackResult, ...prev])
      setRequests((prev) =>
        prev.map((item) =>
          item.id === resultForm.labRequestId || item.labNo === resultForm.labRequestId
            ? { ...item, status: 'Completed' }
            : item,
        ),
      )
      setResultForm(createEmptyResult())
      toast('Lab result uploaded', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to upload lab result', 'err')
      console.error(err)
    }
  }

  const pendingRequests = visibleRequests.filter((request) => request.status !== 'Completed').length
  const completedResults = visibleResults.length
  const flaggedResults = visibleResults.filter((result) =>
    ['high', 'critical'].includes(String(result.flag || '').toLowerCase()),
  ).length

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Laboratory <span>{user?.role === 'Patient' ? 'Results' : 'Workflow'}</span>
          </h2>
          <p>
            {defaultView === 'results'
              ? 'Review diagnostic outcomes and escalation flags'
              : 'Track requests, processing, and released results'}
          </p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Open Requests</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{pendingRequests}</div>
            <div className="s-chg neu">Includes pending and in-process investigations</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Results Available</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{completedResults}</div>
            <div className="s-chg neu">Visible to doctors and patients after upload</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Flagged Findings</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{flaggedResults}</div>
            <div className="s-chg neu">Critical values should trigger referral review</div>
          </div>
        </div>
      </div>

      <div className="g2">
        {(canRequestLabs || canUploadResults) && (
          <div className="card">
            <div className="card-hd">
              <h3>{canUploadResults ? 'Upload Result' : 'Request Lab Test'}</h3>
            </div>
            <div className="card-bd">
              {canUploadResults ? (
                <form onSubmit={handleCreateResult}>
                  <div className="fld">
                    <label>Lab Request</label>
                    <select
                      className="inp"
                      value={resultForm.labRequestId}
                      onChange={(e) =>
                        setResultForm((prev) => ({ ...prev, labRequestId: e.target.value }))
                      }
                    >
                      <option value="">Select request…</option>
                      {requests.map((request) => (
                        <option key={request.id} value={request.id}>
                          {request.labNo || request.id} · {request.patientName} · {request.testName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="fld-row">
                    <div className="fld">
                      <label>Parameter</label>
                      <input
                        className="inp"
                        value={resultForm.parameter}
                        onChange={(e) =>
                          setResultForm((prev) => ({ ...prev, parameter: e.target.value }))
                        }
                      />
                    </div>
                    <div className="fld">
                      <label>Value</label>
                      <input
                        className="inp"
                        value={resultForm.value}
                        onChange={(e) =>
                          setResultForm((prev) => ({ ...prev, value: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="fld-row">
                    <div className="fld">
                      <label>Unit</label>
                      <input
                        className="inp"
                        value={resultForm.unit}
                        onChange={(e) =>
                          setResultForm((prev) => ({ ...prev, unit: e.target.value }))
                        }
                      />
                    </div>
                    <div className="fld">
                      <label>Reference Range</label>
                      <input
                        className="inp"
                        value={resultForm.referenceRange}
                        onChange={(e) =>
                          setResultForm((prev) => ({
                            ...prev,
                            referenceRange: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div className="fld">
                    <label>Flag</label>
                    <select
                      className="inp"
                      value={resultForm.flag}
                      onChange={(e) =>
                        setResultForm((prev) => ({ ...prev, flag: e.target.value }))
                      }
                    >
                      <option value="normal">Normal</option>
                      <option value="low">Low</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div className="fld">
                    <label>Notes</label>
                    <textarea
                      className="inp"
                      value={resultForm.notes}
                      onChange={(e) =>
                        setResultForm((prev) => ({ ...prev, notes: e.target.value }))
                      }
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Release Result
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCreateRequest}>
                  <div className="fld">
                    <label>Patient</label>
                    <select
                      className="inp"
                      value={requestForm.patientId}
                      onChange={(e) =>
                        setRequestForm((prev) => ({ ...prev, patientId: e.target.value }))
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
                  <div className="fld-row">
                    <div className="fld">
                      <label>Test Name</label>
                      <input
                        className="inp"
                        value={requestForm.testName}
                        onChange={(e) =>
                          setRequestForm((prev) => ({ ...prev, testName: e.target.value }))
                        }
                      />
                    </div>
                    <div className="fld">
                      <label>Priority</label>
                      <select
                        className="inp"
                        value={requestForm.priority}
                        onChange={(e) =>
                          setRequestForm((prev) => ({ ...prev, priority: e.target.value }))
                        }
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
                      value={requestForm.clinicalNotes}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          clinicalNotes: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Submit Request
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-hd">
            <h3>{defaultView === 'results' ? 'Latest Results' : 'Requests Ready for Review'}</h3>
          </div>
          <div className="card-bd">
            <div style={{ display: 'grid', gap: 12 }}>
              {(defaultView === 'results' ? visibleResults : visibleRequests)
                .slice(0, 4)
                .map((item) => (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-sm)',
                      padding: 12,
                      background: 'var(--bg-3)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong>{item.patientName}</strong>
                      <span
                        className={
                          defaultView === 'results'
                            ? badgeByFlag[item.flag] || 'badge bn'
                            : badgeByStatus[item.status] || 'badge bn'
                        }
                      >
                        {defaultView === 'results' ? item.flag : item.status}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-2)', marginTop: 6 }}>
                      {defaultView === 'results'
                        ? `${item.parameter}: ${item.value} ${item.unit || ''}`
                        : `${item.testName} · ${item.priority}`}
                    </p>
                    <p style={{ color: 'var(--text-3)', marginTop: 6 }}>
                      {defaultView === 'results'
                        ? `${item.technicianName} · ${item.recordedAt}`
                        : `${item.orderedBy} · ${item.createdAt}`}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Lab Requests</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Request</th>
                <th>Patient</th>
                <th>Test</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    Loading lab requests…
                  </td>
                </tr>
              ) : visibleRequests.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    No lab requests available
                  </td>
                </tr>
              ) : (
                visibleRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong>{request.labNo || request.id}</strong>
                    </td>
                    <td>{request.patientName}</td>
                    <td>{request.testName}</td>
                    <td>{request.priority}</td>
                    <td>
                      <span className={badgeByStatus[request.status] || 'badge bn'}>
                        {request.status}
                      </span>
                    </td>
                    <td>{request.clinicalNotes || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Released Results</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Request</th>
                <th>Parameter</th>
                <th>Value</th>
                <th>Flag</th>
                <th>Released By</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    Loading lab results…
                  </td>
                </tr>
              ) : visibleResults.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    No lab results available
                  </td>
                </tr>
              ) : (
                visibleResults.map((result) => (
                  <tr key={result.id}>
                    <td>{result.patientName}</td>
                    <td>{result.labRequestNo || result.labRequestId}</td>
                    <td>{result.parameter}</td>
                    <td>
                      {result.value} {result.unit || ''}
                    </td>
                    <td>
                      <span className={badgeByFlag[result.flag] || 'badge bn'}>
                        {result.flag}
                      </span>
                    </td>
                    <td>{result.technicianName}</td>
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
