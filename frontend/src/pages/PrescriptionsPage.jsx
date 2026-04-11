import { useEffect, useState } from 'react'

import { useApp } from '../context/AppContext'
import {
  drugAPI,
  prescriptionAPI,
  prescriptionItemAPI,
} from '../services/api'
import { DRUGS, PATS, PRESCRIPTIONS } from '../utils/mockData'

const createEmptyPrescription = () => ({
  patientId: '',
  drugId: '',
  dosage: '',
  frequency: '',
  duration: '',
  quantity: '',
  instructions: '',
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

const statusClass = {
  Pending: 'badge ba',
  Dispensed: 'badge bg',
  Cancelled: 'badge br',
}

export default function PrescriptionsPage() {
  const { user, toast } = useApp()
  const [prescriptions, setPrescriptions] = useState(PRESCRIPTIONS)
  const [drugs, setDrugs] = useState(DRUGS)
  const [patients] = useState(PATS)
  const [form, setForm] = useState(createEmptyPrescription())
  const [loading, setLoading] = useState(false)

  const canPrescribe = user?.role === 'Doctor' || user?.role === 'Administrator'
  const canManagePharmacy =
    user?.role === 'Pharmacist' || user?.role === 'Administrator'

  useEffect(() => {
    loadPharmacyData()
  }, [])

  async function loadPharmacyData() {
    try {
      setLoading(true)
      const [drugData, prescriptionData] = await Promise.all([
        drugAPI.list(),
        prescriptionAPI.list(),
      ])
      setDrugs(Array.isArray(drugData) && drugData.length ? drugData : DRUGS)
      setPrescriptions(
        Array.isArray(prescriptionData) && prescriptionData.length
          ? prescriptionData
          : PRESCRIPTIONS,
      )
    } catch (err) {
      setDrugs(DRUGS)
      setPrescriptions(PRESCRIPTIONS)
      toast('Pharmacy backend unavailable, using local data', 'warn')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const visiblePrescriptions =
    user?.role === 'Patient'
      ? prescriptions.filter((item) => matchesUser(item.patientName, user?.name || ''))
      : prescriptions

  async function handleCreatePrescription(e) {
    e.preventDefault()

    if (!form.patientId || !form.drugId || !form.dosage || !form.frequency) {
      toast('Patient, medication, dosage, and frequency are required', 'err')
      return
    }

    const patient = patients.find((item) => item.id === form.patientId)
    const drug = drugs.find((item) => String(item.id) === String(form.drugId))

    try {
      let createdPrescription
      try {
        createdPrescription = await prescriptionAPI.create({
          patientId: form.patientId,
          notes: form.notes,
        })

        if (createdPrescription?.pk) {
          await prescriptionItemAPI.create({
            prescription: createdPrescription.pk,
            drugId: form.drugId,
            dosage: form.dosage,
            frequency: form.frequency,
            duration: form.duration,
            quantity: form.quantity,
            instructions: form.instructions,
          })
          createdPrescription = await prescriptionAPI.get(createdPrescription.id)
        }
      } catch (apiErr) {
        console.warn('Prescription create failed, using local mode', apiErr)
      }

      const fallbackPrescription = {
        id: `RX-${Date.now()}`,
        rxNumber: `RX-${Date.now()}`,
        patientId: form.patientId,
        patientName: patient?.name || 'Unknown patient',
        doctorName: `Dr. ${user?.name || 'On-call clinician'}`,
        pharmacistName: null,
        status: 'Pending',
        notes: form.notes,
        createdAt: new Date().toLocaleString('en-GB'),
        dispensedAt: null,
        items: [
          {
            id: `RXI-${Date.now()}`,
            drugId: drug?.id,
            drugName: drug?.name || 'Medication',
            dosage: form.dosage,
            frequency: form.frequency,
            duration: form.duration,
            quantity: Number(form.quantity || 0),
            instructions: form.instructions,
          },
        ],
      }

      setPrescriptions((prev) => [createdPrescription || fallbackPrescription, ...prev])
      setForm(createEmptyPrescription())
      toast('Prescription created', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to create prescription', 'err')
      console.error(err)
    }
  }

  async function handleDispense(prescription) {
    try {
      let updatedPrescription
      try {
        updatedPrescription = await prescriptionAPI.dispense(prescription.id, {
          dispensed_at: new Date().toISOString(),
        })
      } catch (apiErr) {
        console.warn('Dispense API failed, using local mode', apiErr)
      }

      const nextPrescription =
        updatedPrescription || {
          ...prescription,
          status: 'Dispensed',
          pharmacistName: user?.name || 'Pharmacy',
          dispensedAt: new Date().toLocaleString('en-GB'),
        }

      setPrescriptions((prev) =>
        prev.map((item) => (item.id === prescription.id ? nextPrescription : item)),
      )
      setDrugs((prev) =>
        prev.map((drug) => {
          const issuedItem = prescription.items?.find(
            (item) => String(item.drugId) === String(drug.id),
          )

          return issuedItem
            ? { ...drug, stock: Math.max(0, Number(drug.stock || 0) - Number(issuedItem.quantity || 0)) }
            : drug
        }),
      )
      toast('Prescription dispensed', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to dispense prescription', 'err')
      console.error(err)
    }
  }

  async function adjustStock(drug, delta) {
    const nextStock = Math.max(0, Number(drug.stock || 0) + delta)

    try {
      let updatedDrug
      try {
        updatedDrug = await drugAPI.update(drug.id, {
          ...drug,
          stock: nextStock,
        })
      } catch (apiErr) {
        console.warn('Drug stock update failed, using local mode', apiErr)
      }

      setDrugs((prev) =>
        prev.map((item) => (item.id === drug.id ? updatedDrug || { ...item, stock: nextStock } : item)),
      )
      toast('Inventory updated', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to update inventory', 'err')
      console.error(err)
    }
  }

  const pendingPrescriptions = visiblePrescriptions.filter((item) => item.status === 'Pending').length
  const dispensedPrescriptions = visiblePrescriptions.filter((item) => item.status === 'Dispensed').length
  const lowStockItems = drugs.filter((drug) => Number(drug.stock || 0) <= Number(drug.reorderLevel || 0)).length

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Prescriptions <span>{canManagePharmacy ? '& Inventory' : ''}</span>
          </h2>
          <p>Medication orders, dispensing, and patient history</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Pending Orders</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{pendingPrescriptions}</div>
            <div className="s-chg neu">Awaiting pharmacist action or patient pickup</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Dispensed</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{dispensedPrescriptions}</div>
            <div className="s-chg neu">Medication history is visible to the patient</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Low Stock Alerts</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{lowStockItems}</div>
            <div className="s-chg neu">Restock before new dispensing cycles begin</div>
          </div>
        </div>
      </div>

      <div className="g2">
        {canPrescribe && (
          <div className="card">
            <div className="card-hd">
              <h3>Write Prescription</h3>
            </div>
            <div className="card-bd">
              <form onSubmit={handleCreatePrescription}>
                <div className="fld-row">
                  <div className="fld">
                    <label>Patient</label>
                    <select
                      className="inp"
                      value={form.patientId}
                      onChange={(e) => setForm((prev) => ({ ...prev, patientId: e.target.value }))}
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
                    <label>Medication</label>
                    <select
                      className="inp"
                      value={form.drugId}
                      onChange={(e) => setForm((prev) => ({ ...prev, drugId: e.target.value }))}
                    >
                      <option value="">Select drug…</option>
                      {drugs.map((drug) => (
                        <option key={drug.id} value={drug.id}>
                          {drug.name} ({drug.strength || 'Standard'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Dosage</label>
                    <input
                      className="inp"
                      value={form.dosage}
                      onChange={(e) => setForm((prev) => ({ ...prev, dosage: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Frequency</label>
                    <input
                      className="inp"
                      value={form.frequency}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, frequency: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Duration</label>
                    <input
                      className="inp"
                      value={form.duration}
                      onChange={(e) => setForm((prev) => ({ ...prev, duration: e.target.value }))}
                    />
                  </div>
                  <div className="fld">
                    <label>Quantity</label>
                    <input
                      type="number"
                      className="inp"
                      value={form.quantity}
                      onChange={(e) => setForm((prev) => ({ ...prev, quantity: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="fld">
                  <label>Instructions</label>
                  <textarea
                    className="inp"
                    value={form.instructions}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, instructions: e.target.value }))
                    }
                  />
                </div>
                <div className="fld">
                  <label>Clinical Notes</label>
                  <textarea
                    className="inp"
                    value={form.notes}
                    onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Save Prescription
                </button>
              </form>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-hd">
            <h3>{canManagePharmacy ? 'Drug Inventory' : 'Medication Summary'}</h3>
          </div>
          <div className="card-bd">
            <div style={{ display: 'grid', gap: 12 }}>
              {drugs.slice(0, 5).map((drug) => (
                <div
                  key={drug.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-sm)',
                    padding: 12,
                    background: 'var(--bg-3)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{drug.name}</strong>
                    <span
                      className={
                        Number(drug.stock || 0) <= Number(drug.reorderLevel || 0)
                          ? 'badge br'
                          : 'badge bg'
                      }
                    >
                      Stock {drug.stock}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-2)', marginTop: 6 }}>
                    {drug.strength || 'Standard'} · {drug.category || 'General'}
                  </p>
                  {canManagePharmacy && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => adjustStock(drug, 10)}>
                        +10
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => adjustStock(drug, -10)}>
                        -10
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Prescription Register</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Prescription</th>
                <th>Patient</th>
                <th>Prescribed By</th>
                <th>Medication</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    Loading prescriptions…
                  </td>
                </tr>
              ) : visiblePrescriptions.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    No prescriptions found
                  </td>
                </tr>
              ) : (
                visiblePrescriptions.map((prescription) => (
                  <tr key={prescription.id}>
                    <td>
                      <strong>{prescription.rxNumber || prescription.id}</strong>
                    </td>
                    <td>{prescription.patientName}</td>
                    <td>{prescription.doctorName}</td>
                    <td>
                      {prescription.items?.map((item) => item.drugName).join(', ') || '—'}
                    </td>
                    <td>
                      <span className={statusClass[prescription.status] || 'badge bn'}>
                        {prescription.status}
                      </span>
                    </td>
                    <td>
                      {canManagePharmacy && prescription.status !== 'Dispensed' ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleDispense(prescription)}
                        >
                          Dispense
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-3)' }}>
                          {prescription.pharmacistName
                            ? `Handled by ${prescription.pharmacistName}`
                            : 'Read only'}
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
