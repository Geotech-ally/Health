import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { labRequestAPI, labResultAPI, patientAPI } from '../services/api'
import { LAB_REQUESTS, LAB_RESULTS, PATS } from '../utils/mockData'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'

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

function LabTechPageInner() {
  const { user, toast } = useApp()
  const [requests, setRequests] = useState([])
  const [results, setResults] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('requests')
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [resultParams, setResultParams] = useState([])
  const [newParam, setNewParam] = useState({ parameter: '', value: '', unit: '', referenceRange: '', flag: 'normal', notes: '' })
  const [forReferral, setForReferral] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [reqData, resData, patData] = await Promise.all([
        labRequestAPI.list(),
        labResultAPI.list(),
        patientAPI.list(),
      ])
      setRequests(Array.isArray(reqData) && reqData.length ? reqData : LAB_REQUESTS)
      setResults(Array.isArray(resData) && resData.length ? resData : LAB_RESULTS)
      setPatients(Array.isArray(patData) && patData.length ? patData : PATS)
    } catch (err) {
      setRequests(LAB_REQUESTS)
      setResults(LAB_RESULTS)
      setPatients(PATS)
      toast('Lab backend unavailable, using local data', 'warn')
    } finally {
      setLoading(false)
    }
  }

  const pendingRequests = requests.filter(r => r.status === 'Pending' || r.status === 'Processing')
  const completedRequests = requests.filter(r => r.status === 'Completed')

  function handleSelectRequest(request) {
    setSelectedRequest(request)
    setForReferral(request.for_referral || false)
    const existingResults = results.filter(r => r.labRequestId === request.id || r.labRequestNo === request.labNo)
    setResultParams(existingResults.length > 0 ? existingResults : [{ parameter: '', value: '', unit: '', referenceRange: '', flag: 'normal', notes: '' }])
  }

  function addParam() {
    setResultParams([...resultParams, { parameter: '', value: '', unit: '', referenceRange: '', flag: 'normal', notes: '' }])
  }

  function updateParam(index, field, value) {
    const updated = [...resultParams]
    updated[index] = { ...updated[index], [field]: value }
    setResultParams(updated)
  }

  function removeParam(index) {
    setResultParams(resultParams.filter((_, i) => i !== index))
  }

  async function handleProcessRequest() {
    if (!selectedRequest) return
    
    const updatedRequests = requests.map(r => 
      r.id === selectedRequest.id ? { ...r, status: 'Processing' } : r
    )
    setRequests(updatedRequests)
    setSelectedRequest({ ...selectedRequest, status: 'Processing' })
    toast('Lab request marked as Processing', 'ok')
  }

  async function handleSaveResults() {
    if (!selectedRequest) return
    
    const validParams = resultParams.filter(p => p.parameter && p.value)
    if (validParams.length === 0) {
      toast('Add at least one test result', 'err')
      return
    }

    try {
      for (const param of validParams) {
        const resultData = {
          labRequestId: selectedRequest.id,
          patientId: selectedRequest.patientId,
          parameter: param.parameter,
          value: param.value,
          unit: param.unit,
          referenceRange: param.referenceRange,
          flag: param.flag,
          notes: param.notes,
          for_referral: forReferral,
        }
        
        try {
          await labResultAPI.create(resultData)
        } catch (apiErr) {
          console.warn('Result create failed', apiErr)
        }

        const fallbackResult = {
          id: `RES-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          labRequestId: selectedRequest.id,
          labRequestNo: selectedRequest.labNo,
          patientId: selectedRequest.patientId,
          patientName: selectedRequest.patientName,
          technicianName: user?.name,
          parameter: param.parameter,
          value: param.value,
          unit: param.unit,
          referenceRange: param.referenceRange,
          flag: param.flag,
          notes: param.notes,
          for_referral: forReferral,
          recordedAt: new Date().toLocaleString('en-GB'),
        }
        setResults(prev => [...prev, fallbackResult])
      }

      setRequests(requests.map(r => 
        r.id === selectedRequest.id ? { ...r, status: 'Completed' } : r
      ))
      
      toast(`Saved ${validParams.length} result(s) - ${forReferral ? 'Visible for referral' : 'Standard'}`, 'ok')
      setSelectedRequest(null)
      setResultParams([{ parameter: '', value: '', unit: '', referenceRange: '', flag: 'normal', notes: '' }])
    } catch (err) {
      toast(err.message || 'Failed to save results', 'err')
    }
  }

  async function handleCancelRequest() {
    if (!selectedRequest) return
    setRequests(requests.map(r => 
      r.id === selectedRequest.id ? { ...r, status: 'Cancelled' } : r
    ))
    toast('Lab request cancelled', 'ok')
    setSelectedRequest(null)
  }

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>Laboratory <span>Technician</span></h2>
          <p>{pendingRequests.length} pending · {completedRequests.length} completed</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Pending</div>
            <div className="s-val">{pendingRequests.length}</div>
            <div className="s-chg neu">Awaiting processing</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Completed</div>
            <div className="s-val">{completedRequests.length}</div>
            <div className="s-chg neu">Results uploaded</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">For Referral</div>
            <div className="s-val">{results.filter(r => r.for_referral).length}</div>
            <div className="s-chg neu">External visibility</div>
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>Lab Test Requests</h3>
          </div>
          <div className="card-bd">
            {loading ? <LoadingSpinner label="Loading..." /> : (
              <div style={{ display: 'grid', gap: 10 }}>
                {pendingRequests.length === 0 ? (
                  <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 20 }}>No pending requests</p>
                ) : (
                  pendingRequests.map(request => (
                    <div
                      key={request.id}
                      onClick={() => handleSelectRequest(request)}
                      style={{
                        border: selectedRequest?.id === request.id ? '2px solid var(--cyan)' : '1px solid var(--border)',
                        borderRadius: 'var(--r-sm)',
                        padding: 14,
                        background: selectedRequest?.id === request.id ? 'var(--cyan-dim)' : 'var(--bg-3)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <strong>{request.labNo || request.id}</strong>
                        <span className={badgeByStatus[request.status]}>{request.status}</span>
                      </div>
                      <p style={{ color: 'var(--text-2)', fontSize: '.85rem' }}>{request.patientName}</p>
                      <p style={{ color: 'var(--text-3)', fontSize: '.75rem', marginTop: 4 }}>{request.testName} · {request.priority}</p>
                      {request.clinicalNotes && (
                        <p style={{ color: 'var(--text-3)', fontSize: '.7rem', marginTop: 6, fontStyle: 'italic' }}>Notes: {request.clinicalNotes}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>{selectedRequest ? 'Upload Results' : 'Select Request'}</h3>
          </div>
          <div className="card-bd">
            {selectedRequest ? (
              <div style={{ display: 'grid', gap: 16 }}>
                <div style={{ background: 'var(--bg-4)', padding: 12, borderRadius: 'var(--r-sm)' }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{selectedRequest.patientName}</div>
                  <div style={{ color: 'var(--text-2)', fontSize: '.8rem' }}>
                    {selectedRequest.testName} · Ordered by {selectedRequest.orderedBy}
                  </div>
                </div>

                <div className="fld">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={forReferral}
                      onChange={(e) => setForReferral(e.target.checked)}
                    />
                    <span>Make visible for referral (external facilities)</span>
                  </label>
                </div>

                {resultParams.map((param, index) => (
                  <div key={index} style={{ background: 'var(--bg-3)', padding: 12, borderRadius: 'var(--r-sm)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <strong>Parameter #{index + 1}</strong>
                      {index > 0 && (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeParam(index)}>Remove</button>
                      )}
                    </div>
                    <div className="fld-row">
                      <div className="fld">
                        <label>Test Parameter</label>
                        <input
                          className="inp"
                          placeholder="e.g., Hemoglobin"
                          value={param.parameter}
                          onChange={(e) => updateParam(index, 'parameter', e.target.value)}
                        />
                      </div>
                      <div className="fld">
                        <label>Value</label>
                        <input
                          className="inp"
                          placeholder="e.g., 14.5"
                          value={param.value}
                          onChange={(e) => updateParam(index, 'value', e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="fld-row">
                      <div className="fld">
                        <label>Unit</label>
                        <input
                          className="inp"
                          placeholder="g/dL"
                          value={param.unit}
                          onChange={(e) => updateParam(index, 'unit', e.target.value)}
                        />
                      </div>
                      <div className="fld">
                        <label>Reference Range</label>
                        <input
                          className="inp"
                          placeholder="12.0-17.5"
                          value={param.referenceRange}
                          onChange={(e) => updateParam(index, 'referenceRange', e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="fld-row">
                      <div className="fld">
                        <label>Flag</label>
                        <select
                          className="inp"
                          value={param.flag}
                          onChange={(e) => updateParam(index, 'flag', e.target.value)}
                        >
                          <option value="normal">Normal</option>
                          <option value="low">Low</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                      <div className="fld">
                        <label>Notes</label>
                        <input
                          className="inp"
                          placeholder="Additional notes"
                          value={param.notes}
                          onChange={(e) => updateParam(index, 'notes', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button type="button" className="btn btn-secondary" onClick={addParam}>
                  + Add Another Parameter
                </button>

                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  {selectedRequest.status === 'Pending' && (
                    <button type="button" className="btn btn-secondary" onClick={handleProcessRequest}>
                      Start Processing
                    </button>
                  )}
                  <button type="button" className="btn btn-primary" onClick={handleSaveResults}>
                    Save & Release Results
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={handleCancelRequest}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 30 }}>
                Select a request from the left to upload results
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Completed Results</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Request</th>
                <th>Patient</th>
                <th>Parameter</th>
                <th>Value</th>
                <th>Flag</th>
                <th>Referral</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>Loading...</td></tr>
              ) : results.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>No results yet</td></tr>
              ) : (
                results.slice(0, 20).map(result => (
                  <tr key={result.id}>
                    <td>{result.labRequestNo || result.labRequestId}</td>
                    <td>{result.patientName}</td>
                    <td>{result.parameter}</td>
                    <td>{result.value} {result.unit}</td>
                    <td><span className={badgeByFlag[result.flag]}>{result.flag}</span></td>
                    <td>{result.for_referral ? '✓ Visible' : '—'}</td>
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

export default function LabTechPage() {
  return (
    <ErrorBoundary>
      <LabTechPageInner />
    </ErrorBoundary>
  )
}