import { useEffect, useMemo, useState } from 'react'

import {
  APPTS,
  FIN_INVOICES,
  FIN_PAYMENTS,
  LAB_REQUESTS,
  PRESCRIPTIONS,
} from '../../utils/mockData'

const stages = [
  { label: 'Triage / Check-in', short: 'Triage', wait: 8 },
  { label: 'Doctor Consult', short: 'Consult', wait: 12 },
  { label: 'Lab Diagnostics', short: 'Lab', wait: 18 },
  { label: 'Pharmacy', short: 'Pharmacy', wait: 10 },
  { label: 'Cashier / Cleared', short: 'Cashier', wait: 6 },
]

const matchesPatient = (record, patientName) => {
  if (!patientName) return false
  const wanted = String(patientName).trim().toLowerCase()
  return [record?.patientName, record?.p, record?.patient, record?.name]
    .some((value) => String(value || '').trim().toLowerCase() === wanted)
}

function getJourney(name) {
  const appointment = APPTS.find((item) => matchesPatient(item, name))
  const lab = LAB_REQUESTS.find((item) => matchesPatient(item, name))
  const prescription = PRESCRIPTIONS.find((item) => matchesPatient(item, name))
  const invoice = FIN_INVOICES.find((item) => matchesPatient(item, name))
  const payments = FIN_PAYMENTS.filter((item) => matchesPatient(item, name))

  const paid = invoice
    ? Number(invoice.balance) === 0 || invoice.status === 'Paid'
    : payments.some((item) => item.status === 'Completed')
  const labComplete = !lab || ['completed', 'released'].includes(String(lab.status).toLowerCase())
  const prescriptionDispensed = !prescription || String(prescription.status).toLowerCase() === 'dispensed'
  const invoiceOutstanding = invoice && Number(invoice.balance) > 0
  const appointmentComplete = appointment
    && String(appointment.s).toLowerCase() === 'completed'
    && labComplete
    && prescriptionDispensed
    && !invoiceOutstanding

  if (paid || appointmentComplete) return { stage: 5, complete: true }
  if (invoiceOutstanding) return { stage: 5, complete: false }
  if (prescription && !prescriptionDispensed) return { stage: 4, complete: false }
  if (lab && !labComplete) return { stage: 3, complete: false }
  if (appointment && ['in progress', 'urgent'].includes(String(appointment.s).toLowerCase())) {
    return { stage: 2, complete: false }
  }
  return { stage: 1, complete: false }
}

export default function PatientJourneyStepper({
  patientName,
  patients = [],
  compact = false,
  locked = false,
  showAll = false,
}) {
  const patientOptions = patients.length ? patients : [
    ...new Map(
      APPTS.map((appointment) => [appointment.p, { name: appointment.p, id: appointment.p }]),
    ).values(),
  ]
  const [selectedName, setSelectedName] = useState(
    patientName || patientOptions[0]?.name || '',
  )
  const [showEstimate, setShowEstimate] = useState(!compact)

  useEffect(() => {
    if (patientName) setSelectedName(patientName)
  }, [patientName])

  const activePatients = useMemo(() => {
    const activeNames = new Set(
      APPTS
        .filter((appointment) => !['completed', 'cancelled'].includes(String(appointment.s).toLowerCase()))
        .map((appointment) => appointment.p),
    )
    return patientOptions.filter((patient) => activeNames.has(patient.name))
  }, [patientOptions])

  const activeStage = useMemo(() => {
    return getJourney(selectedName)
  }, [selectedName])

  const activeIndex = Math.max(0, activeStage.stage - 1)

  return (
    <section className={`journey-card${compact ? ' journey-card-compact' : ''}`}>
      {!compact && (
        <div className="journey-header">
          <div>
            <span className="journey-kicker">Live patient flow</span>
            <h2>Patient Journey</h2>
          </div>
          {!locked && patientOptions.length > 0 && (
            <label className="journey-select">
              <span>Patient</span>
              <select
                value={selectedName}
                onChange={(event) => {
                  setSelectedName(event.target.value)
                  setShowEstimate(true)
                }}
              >
                {patientOptions.map((patient) => (
                  <option key={patient.id || patient.name} value={patient.name}>
                    {patient.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {showAll && !compact && (
        <div className="journey-patient-list" aria-label="Active patient journeys">
          {activePatients.map((patient) => {
            const journey = getJourney(patient.name)
            const isSelected = selectedName === patient.name
            return (
              <button
                type="button"
                className={`journey-patient-option${isSelected ? ' selected' : ''}`}
                key={patient.id || patient.name}
                onClick={() => setSelectedName(patient.name)}
                aria-pressed={isSelected}
              >
                <span>{patient.name}</span>
                <strong>{journey.complete ? 'Cleared' : stages[journey.stage - 1].short}</strong>
              </button>
            )
          })}
        </div>
      )}

      <button
        type="button"
        className="journey-interaction"
        onClick={() => setShowEstimate((visible) => !visible)}
        aria-expanded={showEstimate}
      >
        <div className="journey-track" aria-label={`Patient journey, stage ${activeStage.stage} of 5`}>
          {stages.map((stage, index) => {
            const status = activeStage.complete || index < activeIndex
              ? 'completed'
              : index === activeIndex ? 'active' : 'upcoming'
            return (
              <div className={`journey-stage journey-${status}`} key={stage.label}>
                <div className="journey-node">
                  {status === 'completed' ? (
                    <span aria-label="Completed">✓</span>
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>
                <span className="journey-label">{compact ? stage.short : stage.label}</span>
                {index < stages.length - 1 && <span className="journey-connector" />}
              </div>
            )
          })}
        </div>
      </button>

      {showEstimate && (
        <div className="journey-estimate">
          <span className="journey-estimate-dot" />
          <strong>{stages[activeIndex].short}</strong>
          <span>
            {selectedName ? ` · Estimated wait reduction: ${stages[activeIndex].wait} min` : ''}
          </span>
        </div>
      )}
    </section>
  )
}
