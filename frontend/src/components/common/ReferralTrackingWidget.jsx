import Icon from './Icon'

const stageLabels = [
  'Pending Approval',
  'Accepted by Receiving Facility',
  'Patient In Transit',
  'Care Completed & Feedback Sent',
]

function stageIndex(referral) {
  if (referral.status === 'Completed' || referral.completedAt) return { index: 3, complete: true }
  if (String(referral.status).toLowerCase() === 'in transit') return { index: 2, complete: false }
  if (referral.status === 'Accepted' || referral.acceptedAt) return { index: 1, complete: false }
  return { index: 0, complete: false }
}

function getMflCode(referral, direction) {
  const facility = referral[`${direction}Facility`] || referral[`${direction}_facility`] || {}
  return referral[`${direction}FacilityMflCode`]
    || referral[`${direction}_facility_mfl_code`]
    || referral[`${direction}MflCode`]
    || referral[`${direction}_mfl_code`]
    || facility.mflCode
    || facility.mfl_code
    || ''
}

export default function ReferralTrackingWidget({ referrals = [], compact = false }) {
  const visible = referrals
    .filter((referral) =>
      referral.status !== 'Cancelled'
      && referral.status !== 'Rejected'
      && (!compact || referral.status !== 'Completed'),
    )
    .slice(0, compact ? 2 : 3)

  if (!visible.length) {
    return (
      <section className="referral-tracker referral-tracker-empty">
        <p>No active inter-facility referrals.</p>
      </section>
    )
  }

  return (
    <section className={`referral-tracker${compact ? ' referral-tracker-compact' : ''}`}>
      {!compact && (
        <div className="referral-tracker-header">
          <div>
            <span className="journey-kicker">Inter-facility network</span>
            <h2>Tiered Referral Tracking</h2>
          </div>
          <span className="badge bg">{visible.length} active</span>
        </div>
      )}

      <div className="referral-network-list">
        {visible.map((referral) => {
          const progress = stageIndex(referral)
          const priority = String(referral.priority || 'Routine')
          const priorityClass =
            priority === 'Emergency' ? 'urgency-emergency'
              : priority === 'Urgent' ? 'urgency-urgent'
                : 'urgency-routine'
          const fromMflCode = getMflCode(referral, 'from')
          const toMflCode = getMflCode(referral, 'to')

          return (
            <article className="referral-network" key={referral.id}>
              <div className="facility-route">
                <div className="facility-node">
                  <strong>{referral.fromFacilityName || 'Source facility'}</strong>
                  <div className="facility-node-badges">
                    <span className="level-badge">{referral.fromFacilityLevel || 'Level 3 Health Centre'}</span>
                    <span className={fromMflCode ? 'mfl-code-tag' : 'mfl-code-tag mfl-code-pending'}>
                      {fromMflCode ? `MFL ${fromMflCode}` : 'MFL code pending'}
                    </span>
                  </div>
                </div>
                <div className="route-transit" aria-label="Referral in transit">
                  <span />
                  <Icon name="arrowUpRight" size={16} />
                  <span />
                </div>
                <div className="facility-node facility-node-destination">
                  <strong>{referral.toFacilityName || 'Receiving facility'}</strong>
                  <div className="facility-node-badges facility-node-badges-destination">
                    <span className="level-badge">{referral.toFacilityLevel || 'Level 5 County Referral Hospital'}</span>
                    <span className={toMflCode ? 'mfl-code-tag' : 'mfl-code-tag mfl-code-pending'}>
                      {toMflCode ? `MFL ${toMflCode}` : 'MFL code pending'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="referral-network-meta">
                <div>
                  <strong>{referral.patientName}</strong>
                  <span>{referral.specialtyRequired || referral.reason || 'Clinical transfer'}</span>
                </div>
                <span className={`urgency-pill ${priorityClass}`}>{priority}</span>
              </div>

              <div className="referral-progress" aria-label={`Referral stage ${progress.index + 1} of 4`}>
                <div className="referral-progress-line">
                  {stageLabels.map((label, index) => (
                    <div
                      className={`referral-progress-step ${
                        progress.complete || index < progress.index
                          ? 'complete'
                          : index === progress.index ? 'active' : ''
                      }`}
                      key={label}
                    >
                      <span>{progress.complete || index < progress.index ? '✓' : index + 1}</span>
                      {!compact && <small>{label}</small>}
                    </div>
                  ))}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
