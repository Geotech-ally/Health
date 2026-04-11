import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { drugAPI, prescriptionAPI, prescriptionItemAPI, patientAPI } from '../services/api'
import { DRUGS, PRESCRIPTIONS, PATS } from '../utils/mockData'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'

const statusClass = {
  Pending: 'badge ba',
  Dispensed: 'badge bg',
  Cancelled: 'badge br',
}

function PharmacyPageInner() {
  const { user, toast } = useApp()
  const [prescriptions, setPrescriptions] = useState([])
  const [drugs, setDrugs] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('prescriptions')
  const [selectedPrescription, setSelectedPrescription] = useState(null)
  const [patientHistory, setPatientHistory] = useState([])
  const [inventoryForm, setInventoryForm] = useState({ name: '', strength: '', category: '', stock: 0, reorderLevel: 0, unit: 'tablets', price: 0 })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [drugData, prescriptionData, patData] = await Promise.all([
        drugAPI.list(),
        prescriptionAPI.list(),
        patientAPI.list(),
      ])
      setDrugs(Array.isArray(drugData) && drugData.length ? drugData : DRUGS)
      setPrescriptions(Array.isArray(prescriptionData) && prescriptionData.length ? prescriptionData : PRESCRIPTIONS)
      setPatients(Array.isArray(patData) && patData.length ? patData : PATS)
    } catch (err) {
      setDrugs(DRUGS)
      setPrescriptions(PRESCRIPTIONS)
      setPatients(PATS)
      toast('Pharmacy backend unavailable, using local data', 'warn')
    } finally {
      setLoading(false)
    }
  }

  const pendingRx = prescriptions.filter(p => p.status === 'Pending')
  const dispensedRx = prescriptions.filter(p => p.status === 'Dispensed')
  const lowStock = drugs.filter(d => Number(d.stock || 0) <= Number(d.reorderLevel || 0))

  async function handleSelectPrescription(rx) {
    setSelectedPrescription(rx)
    const history = prescriptions.filter(p => 
      p.patientId === rx.patientId && p.status === 'Dispensed'
    )
    setPatientHistory(history)
  }

  async function handleDispense() {
    if (!selectedPrescription) return

    try {
      let updated
      try {
        updated = await prescriptionAPI.dispense(selectedPrescription.id, {
          dispensed_at: new Date().toISOString(),
        })
      } catch (apiErr) {
        console.warn('Dispense API failed', apiErr)
      }

      const dispensed = {
        ...selectedPrescription,
        status: 'Dispensed',
        pharmacistName: user?.name,
        dispensedAt: new Date().toLocaleString('en-GB'),
      }

      setPrescriptions(prev => prev.map(p => p.id === selectedPrescription.id ? dispensed : p))

      const drugUpdates = selectedPrescription.items?.map(item => {
        const drug = drugs.find(d => String(d.id) === String(item.drugId))
        if (drug) {
          const newStock = Math.max(0, Number(drug.stock || 0) - Number(item.quantity || 0))
          return { ...drug, stock: newStock }
        }
        return null
      }).filter(Boolean)

      if (drugUpdates.length > 0) {
        setDrugs(prev => prev.map(d => {
          const update = drugUpdates.find(u => u.id === d.id)
          return update || d
        }))
      }

      toast('Prescription dispensed', 'ok')
      setSelectedPrescription(dispensed)
    } catch (err) {
      toast(err.message || 'Failed to dispense', 'err')
    }
  }

  async function handleCancelRX() {
    if (!selectedPrescription) return
    setPrescriptions(prev => prev.map(p => 
      p.id === selectedPrescription.id ? { ...p, status: 'Cancelled' } : p
    ))
    toast('Prescription cancelled', 'ok')
    setSelectedPrescription(null)
  }

  async function adjustStock(drugId, delta) {
    const drug = drugs.find(d => d.id === drugId)
    if (!drug) return

    const newStock = Math.max(0, Number(drug.stock || 0) + delta)

    try {
      let updated
      try {
        updated = await drugAPI.update(drugId, { ...drug, stock: newStock })
      } catch (apiErr) {
        console.warn('Drug update failed', apiErr)
      }

      setDrugs(prev => prev.map(d => d.id === drugId ? updated || { ...d, stock: newStock } : d))
      toast('Inventory updated', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to update stock', 'err')
    }
  }

  async function handleAddDrug() {
    if (!inventoryForm.name) {
      toast('Drug name required', 'err')
      return
    }

    try {
      let created
      try {
        created = await drugAPI.create(inventoryForm)
      } catch (apiErr) {
        console.warn('Drug create failed', apiErr)
      }

      const newDrug = {
        id: `DRG-${Date.now()}`,
        ...inventoryForm,
      }

      setDrugs(prev => [...prev, created || newDrug])
      setInventoryForm({ name: '', strength: '', category: '', stock: 0, reorderLevel: 0, unit: 'tablets', price: 0 })
      toast('Drug added to inventory', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to add drug', 'err')
    }
  }

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>Pharmacy <span>Dispensing</span></h2>
          <p>{pendingRx.length} pending · {dispensedRx.length} dispensed</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Pending</div>
            <div className="s-val">{pendingRx.length}</div>
            <div className="s-chg neu">Awaiting dispensing</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Dispensed</div>
            <div className="s-val">{dispensedRx.length}</div>
            <div className="s-chg neu">This period</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Low Stock</div>
            <div className="s-val">{lowStock.length}</div>
            <div className="s-chg neu">Reorder needed</div>
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Pending Prescriptions</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'prescriptions' ? 'active' : ''}`}
                  onClick={() => setView('prescriptions')}
                >
                  Prescriptions
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'inventory' ? 'active' : ''}`}
                  onClick={() => setView('inventory')}
                >
                  Inventory
                </button>
              </div>
            </div>
          </div>
          <div className="card-bd">
            {loading ? <LoadingSpinner label="Loading..." /> : view === 'prescriptions' ? (
              <div style={{ display: 'grid', gap: 10 }}>
                {pendingRx.length === 0 ? (
                  <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 20 }}>No pending prescriptions</p>
                ) : (
                  pendingRx.map(rx => (
                    <div
                      key={rx.id}
                      onClick={() => handleSelectPrescription(rx)}
                      style={{
                        border: selectedPrescription?.id === rx.id ? '2px solid var(--cyan)' : '1px solid var(--border)',
                        borderRadius: 'var(--r-sm)',
                        padding: 14,
                        background: selectedPrescription?.id === rx.id ? 'var(--cyan-dim)' : 'var(--bg-3)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <strong>{rx.rxNumber || rx.id}</strong>
                        <span className={statusClass[rx.status]}>{rx.status}</span>
                      </div>
                      <p style={{ color: 'var(--text-2)', fontSize: '.85rem' }}>{rx.patientName}</p>
                      <p style={{ color: 'var(--text-3)', fontSize: '.75rem', marginTop: 4 }}>
                        {rx.items?.map(i => i.drugName).join(', ') || 'Medication'}
                      </p>
                      <p style={{ color: 'var(--text-3)', fontSize: '.7rem', marginTop: 4 }}>
                        By {rx.doctorName}
                      </p>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                <div className="fld">
                  <label>Add New Drug</label>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Drug Name</label>
                    <input
                      className="inp"
                      placeholder="e.g., Paracetamol"
                      value={inventoryForm.name}
                      onChange={(e) => setInventoryForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Strength</label>
                    <input
                      className="inp"
                      placeholder="500mg"
                      value={inventoryForm.strength}
                      onChange={(e) => setInventoryForm(prev => ({ ...prev, strength: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Category</label>
                    <select
                      className="inp"
                      value={inventoryForm.category}
                      onChange={(e) => setInventoryForm(prev => ({ ...prev, category: e.target.value }))}
                    >
                      <option value="">Select category</option>
                      <option value="Analgesics">Analgesics</option>
                      <option value="Antibiotics">Antibiotics</option>
                      <option value="Antidiabetics">Antidiabetics</option>
                      <option value="Antihypertensives">Antihypertensives</option>
                      <option value="Antivirals">Antivirals</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="fld">
                    <label>Unit</label>
                    <select
                      className="inp"
                      value={inventoryForm.unit}
                      onChange={(e) => setInventoryForm(prev => ({ ...prev, unit: e.target.value }))}
                    >
                      <option value="tablets">Tablets</option>
                      <option value="capsules">Capsules</option>
                      <option value="ml">ml</option>
                      <option value="vials">Vials</option>
                      <option value="injections">Injections</option>
                    </select>
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Stock Qty</label>
                    <input
                      type="number"
                      className="inp"
                      value={inventoryForm.stock}
                      onChange={(e) => setInventoryForm(prev => ({ ...prev, stock: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Reorder Level</label>
                    <input
                      type="number"
                      className="inp"
                      value={inventoryForm.reorderLevel}
                      onChange={(e) => setInventoryForm(prev => ({ ...prev, reorderLevel: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                </div>
                <button type="button" className="btn btn-primary" onClick={handleAddDrug}>
                  Add to Inventory
                </button>

                <div style={{ marginTop: 20 }}>
                  <h4 style={{ marginBottom: 10 }}>Current Inventory</h4>
                  {drugs.slice(0, 10).map(drug => (
                    <div key={drug.id} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '10px 12px',
                      background: 'var(--bg-3)',
                      borderRadius: 'var(--r-sm)',
                      marginBottom: 8,
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '.85rem' }}>{drug.name}</div>
                        <div style={{ color: 'var(--text-3)', fontSize: '.75rem' }}>{drug.strength} · {drug.category}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className={Number(drug.stock) <= Number(drug.reorderLevel) ? 'badge br' : 'badge bg'}>
                          {drug.stock} {drug.unit}
                        </span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button 
                            type="button" 
                            className="btn btn-ghost btn-sm" 
                            onClick={() => adjustStock(drug.id, 10)}
                          >
                            +10
                          </button>
                          <button 
                            type="button" 
                            className="btn btn-ghost btn-sm" 
                            onClick={() => adjustStock(drug.id, -10)}
                          >
                            -10
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>{selectedPrescription ? 'Dispense Medication' : 'Select Prescription'}</h3>
          </div>
          <div className="card-bd">
            {selectedPrescription ? (
              <div style={{ display: 'grid', gap: 16 }}>
                <div style={{ background: 'var(--bg-4)', padding: 14, borderRadius: 'var(--r-sm)' }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{selectedPrescription.patientName}</div>
                  <div style={{ color: 'var(--text-2)', fontSize: '.8rem' }}>{selectedPrescription.rxNumber}</div>
                  <div style={{ color: 'var(--text-3)', fontSize: '.75rem', marginTop: 6 }}>
                    Prescribed by {selectedPrescription.doctorName}
                  </div>
                </div>

                <div>
                  <h4 style={{ marginBottom: 10 }}>Prescribed Medications</h4>
                  {selectedPrescription.items?.map((item, idx) => (
                    <div key={idx} style={{ 
                      padding: 12, 
                      background: 'var(--bg-3)', 
                      borderRadius: 'var(--r-sm)',
                      marginBottom: 8,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong>{item.drugName}</strong>
                        <span style={{ color: 'var(--text-2)' }}>Qty: {item.quantity}</span>
                      </div>
                      <div style={{ fontSize: '.8rem', color: 'var(--text-2)', marginTop: 4 }}>
                        {item.dosage} · {item.frequency} · {item.duration}
                      </div>
                      {item.instructions && (
                        <div style={{ fontSize: '.75rem', color: 'var(--text-3)', marginTop: 6, fontStyle: 'italic' }}>
                          {item.instructions}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {selectedPrescription.notes && (
                  <div style={{ padding: 12, background: 'var(--cyan-dim)', borderRadius: 'var(--r-sm)' }}>
                    <div style={{ fontSize: '.75rem', fontWeight: 600, color: 'var(--cyan)', marginBottom: 4 }}>Clinical Notes</div>
                    <div style={{ fontSize: '.85rem' }}>{selectedPrescription.notes}</div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10 }}>
                  <button 
                    type="button" 
                    className="btn btn-primary" 
                    onClick={handleDispense}
                    disabled={selectedPrescription.status === 'Dispensed'}
                  >
                    {selectedPrescription.status === 'Dispensed' ? 'Already Dispensed' : 'Dispense Medication'}
                  </button>
                  {selectedPrescription.status !== 'Dispensed' && (
                    <button type="button" className="btn btn-ghost" onClick={handleCancelRX}>
                      Cancel
                    </button>
                  )}
                </div>

                {patientHistory.length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <h4 style={{ marginBottom: 10 }}>Patient Medication History</h4>
                    {patientHistory.map((h, idx) => (
                      <div key={idx} style={{ 
                        padding: 10, 
                        background: 'var(--bg-3)', 
                        borderRadius: 'var(--r-sm)',
                        marginBottom: 6,
                        fontSize: '.8rem',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>{h.items?.map(i => i.drugName).join(', ')}</span>
                          <span style={{ color: 'var(--text-3)' }}>{h.dispensedAt}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 30 }}>
                Select a prescription from the left to dispense
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Dispensing History</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Prescription</th>
                <th>Patient</th>
                <th>Medication</th>
                <th>Prescribed By</th>
                <th>Dispensed By</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>Loading...</td></tr>
              ) : prescriptions.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>No prescriptions</td></tr>
              ) : (
                prescriptions.slice(0, 15).map(rx => (
                  <tr key={rx.id}>
                    <td><strong>{rx.rxNumber || rx.id}</strong></td>
                    <td>{rx.patientName}</td>
                    <td>{rx.items?.map(i => i.drugName).join(', ') || '—'}</td>
                    <td>{rx.doctorName}</td>
                    <td>{rx.pharmacistName || '—'}</td>
                    <td><span className={statusClass[rx.status]}>{rx.status}</span></td>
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

export default function PharmacyPage() {
  return (
    <ErrorBoundary>
      <PharmacyPageInner />
    </ErrorBoundary>
  )
}