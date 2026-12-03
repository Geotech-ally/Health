import { useEffect, useMemo, useRef, useState } from 'react'

import Icon from '../common/Icon'
import { FACILITIES, PATS, REFERRALS } from '../../utils/mockData'

const integrations = [
  {
    id: 'khie',
    name: 'Kenya Health Information Exchange (KHIE) / Client Registry (CR)',
    description: 'Maisha Namba and national patient lookup with cross-facility record exchange.',
    standard: 'FHIR R4 Patient resource ready',
    readiness: 'FHIR R4',
    result: '142 ms · FHIR R4 JSON validated',
  },
  {
    id: 'sha',
    name: 'Social Health Authority (SHA / SHIF) Claims Gateway',
    description: 'Member eligibility, pre-authorization, and e-claim submission workflows.',
    standard: 'API / Webhook ready',
    readiness: 'Claims gateway',
    result: '168 ms · Claims schema validated',
  },
  {
    id: 'kmhfr',
    name: 'Kenya Master Health Facility Registry (KMHFR)',
    description: 'MFL code and Level 1–6 facility directory synchronization for referrals.',
    standard: 'Facility directory schema ready',
    readiness: 'KMHFR / MFL',
    result: '132 ms · Facility schema validated',
  },
  {
    id: 'khis',
    name: 'KHIS (DHIS2) Epidemiological & MoH Reporting',
    description: 'Monthly MOH 705 / 717 morbidity, laboratory surveillance, and workload exports.',
    standard: 'DHIS2 export schema ready',
    readiness: 'KHIS / DHIS2',
    result: '156 ms · DHIS2 export schema validated',
  },
]

function toFhirInstant(value) {
  const parsed = value ? new Date(value) : new Date()
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString()
}

function createSampleBundle() {
  const referral = REFERRALS[0]
  const patient = PATS.find((item) => item.id === referral?.patientId) || PATS[0]
  const source = FACILITIES.find((item) => item.id === referral?.fromFacilityId)
  const destination = FACILITIES.find((item) => item.id === referral?.toFacilityId)
  const patientUrl = 'urn:uuid:4b274a23-e8cc-4cd7-97a9-df1f0f9f0121'
  const sourceUrl = 'urn:uuid:8b75e4c1-8742-4c57-b1e7-9e85d0419c21'
  const destinationUrl = 'urn:uuid:8b75e4c1-8742-4c57-b1e7-9e85d0419c22'
  const priority = String(referral?.priority || '').toLowerCase()

  const entries = [{
    fullUrl: patientUrl,
    resource: {
      resourceType: 'Patient',
      id: patient.id,
      identifier: [{
        use: 'usual',
        type: { text: 'Local patient record number' },
        system: 'https://nexacare.example/identifiers/patient',
        value: patient.id,
      }],
      name: [{ use: 'official', text: patient.name }],
      gender: patient.sex === 'M' ? 'male' : patient.sex === 'F' ? 'female' : 'unknown',
      ...(patient.dob ? { birthDate: patient.dob } : {}),
      ...(patient.ph ? { telecom: [{ system: 'phone', value: patient.ph, use: 'mobile' }] } : {}),
    },
  }]

  const facilityEntry = (facility, fullUrl) => ({
    fullUrl,
    resource: {
      resourceType: 'Organization',
      id: facility.id,
      identifier: [{
        use: 'usual',
        system: 'https://nexacare.example/identifiers/facility',
        value: facility.code || facility.id,
      }],
      active: facility.status !== 'Inactive',
      type: [{ text: facility.type || 'Healthcare facility' }],
      name: facility.name,
      address: [{
        city: facility.town,
        district: facility.county,
        country: 'KE',
      }],
    },
  })

  if (source) entries.push(facilityEntry(source, sourceUrl))
  if (destination) entries.push(facilityEntry(destination, destinationUrl))

  entries.push({
    fullUrl: 'urn:uuid:45f95135-7315-4c54-a052-754df4156431',
    resource: {
      resourceType: 'ServiceRequest',
      id: referral.id,
      identifier: [{
        system: 'https://nexacare.example/identifiers/referral',
        value: referral.referralNo || referral.id,
      }],
      status: referral.status === 'Completed'
        ? 'completed'
        : referral.status === 'Accepted' || String(referral.status).toLowerCase() === 'in transit'
          ? 'active'
          : 'draft',
      intent: 'order',
      category: [{ text: 'Inter-facility referral' }],
      priority: priority === 'emergency' ? 'stat' : priority === 'urgent' ? 'urgent' : 'routine',
      code: { text: referral.specialtyRequired || referral.reason || 'Clinical referral' },
      subject: { reference: patientUrl, display: patient.name },
      ...(source ? { requester: { reference: sourceUrl, display: source.name } } : {}),
      ...(destination ? { performer: [{ reference: destinationUrl, display: destination.name }] } : {}),
      ...(referral.diagnosis ? { reasonCode: [{ text: referral.diagnosis }] } : {}),
      ...(referral.requestedAt ? { authoredOn: toFhirInstant(referral.requestedAt) } : {}),
      ...(referral.patientNotes ? { note: [{ text: referral.patientNotes }] } : {}),
    },
  })

  return {
    resourceType: 'Bundle',
    id: `summit-demo-${String(referral.id).toLowerCase()}`,
    type: 'collection',
    timestamp: toFhirInstant(referral.requestedAt),
    entry: entries,
  }
}

export default function GovInteroperabilityPanel() {
  const [checks, setChecks] = useState({})
  const [showPayload, setShowPayload] = useState(false)
  const timers = useRef(new Map())
  const payload = useMemo(createSampleBundle, [])

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
  }, [])

  function testHandshake(integration) {
    if (timers.current.has(integration.id)) return
    setChecks((current) => ({ ...current, [integration.id]: { state: 'checking' } }))
    const timer = window.setTimeout(() => {
      setChecks((current) => ({
        ...current,
        [integration.id]: { state: 'success', result: integration.result },
      }))
      timers.current.delete(integration.id)
    }, 650)
    timers.current.set(integration.id, timer)
  }

  return (
    <section className="gov-interoperability" aria-labelledby="gov-interoperability-title">
      <header className="gov-hub-header">
        <div>
          <span className="journey-kicker">National interoperability</span>
          <h2 id="gov-interoperability-title">Government Systems Integration</h2>
          <p>Standards and registry readiness for Kenya’s digital health ecosystem.</p>
        </div>
        <button type="button" className="btn btn-ghost gov-payload-button" onClick={() => setShowPayload(true)}>
          <Icon name="clipboard" size={16} />
          Preview HL7 FHIR R4 Payload
        </button>
      </header>

      <div className="gov-demo-notice" role="note">
        <span className="gov-demo-dot" />
        Summit demo mode: handshake checks are simulated locally; no external systems are contacted.
      </div>

      <div className="gov-integration-grid">
        {integrations.map((integration) => {
          const check = checks[integration.id]
          return (
            <article className="gov-integration-card" key={integration.id}>
              <div className="gov-integration-card-top">
                <span className="gov-integration-icon"><Icon name="building" size={18} /></span>
                <span className="gov-readiness-tag">{integration.readiness}</span>
              </div>
              <h3>{integration.name}</h3>
              <p>{integration.description}</p>
              <strong className="gov-integration-standard">{integration.standard}</strong>
              <div className="gov-handshake-result" aria-live="polite">
                {check?.state === 'checking' ? (
                  <span><span className="gov-check-spinner" /> Testing handshake…</span>
                ) : check?.state === 'success' ? (
                  <span className="gov-handshake-success"><Icon name="check" size={14} /> {check.result}</span>
                ) : (
                  <span className="gov-handshake-idle">Demo schema ready · handshake not run</span>
                )}
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm gov-handshake-button"
                disabled={check?.state === 'checking'}
                onClick={() => testHandshake(integration)}
              >
                {check?.state === 'checking' ? 'Testing…' : 'Test Handshake / Sync Schema'}
              </button>
            </article>
          )
        })}
      </div>

      {showPayload && (
        <div className="fhir-preview-backdrop" role="presentation" onMouseDown={() => setShowPayload(false)}>
          <section
            className="fhir-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fhir-preview-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="fhir-preview-header">
              <div>
                <span className="gov-readiness-tag">FHIR R4 · Bundle</span>
                <h2 id="fhir-preview-title">Sample Interoperability Payload</h2>
                <p>Synthetic mock patient and referral data; preview only, not transmitted.</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPayload(false)}>Close</button>
            </header>
            <pre className="fhir-json-preview">{JSON.stringify(payload, null, 2)}</pre>
          </section>
        </div>
      )}
    </section>
  )
}
