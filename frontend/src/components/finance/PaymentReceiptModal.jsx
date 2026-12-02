import { useEffect, useMemo } from 'react'

const currency = new Intl.NumberFormat('en-KE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;')

export function createReceiptNumber(paymentId, date = new Date()) {
  const parsedDate = new Date(date)
  const year = Number.isNaN(parsedDate.getTime())
    ? new Date().getFullYear()
    : parsedDate.getFullYear()
  const suffix = String(paymentId || Date.now())
    .replace(/[^a-z0-9]/gi, '')
    .slice(-8)
    .padStart(8, '0')
    .toUpperCase()
  return `RCT-${year}-${suffix}`
}

function getReceiptItems(invoice, payment) {
  let items = invoice?.services || invoice?.items
  if (!Array.isArray(items) && typeof invoice?.notes === 'string') {
    try {
      const parsed = JSON.parse(invoice.notes)
      if (Array.isArray(parsed)) items = parsed
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
  }

  if (Array.isArray(items) && items.length) {
    return items.map((item) => {
      const description = item.label || item.description || item.service || item.name || item.type || 'Hospital service'
      const departmentHint = `${item.department || ''} ${item.type || ''} ${description}`.toLowerCase()
      const department = departmentHint.includes('lab')
        ? 'Laboratory'
        : departmentHint.includes('pharmacy') || departmentHint.includes('drug') || departmentHint.includes('medication')
          ? 'Pharmacy'
          : 'Consultation'
      const quantity = Number(item.quantity ?? item.qty ?? 1)
      const amount = Number(item.amount ?? item.total ?? (Number(item.price || 0) * quantity))
      return { description, department, quantity, amount }
    })
  }

  const total = Number(invoice?.total ?? invoice?.total_amount ?? payment?.amount ?? 0)
  const service = invoice?.service || invoice?.description || 'Hospital services'
  const departmentHint = String(service).toLowerCase()
  const department = departmentHint.includes('lab')
    ? 'Laboratory'
    : departmentHint.includes('pharmacy') || departmentHint.includes('drug') || departmentHint.includes('medication')
      ? 'Pharmacy'
      : 'Consultation'
  return [{ description: service, department, quantity: 1, amount: total }]
}

function getMethodLabel(method = '') {
  const normalized = String(method).toLowerCase()
  if (normalized.includes('mpesa') || normalized.includes('mobile')) return 'M-Pesa'
  if (normalized.includes('sha') || normalized.includes('nhif') || normalized.includes('insurance')) {
    return 'SHA / Insurance'
  }
  if (normalized.includes('cash')) return 'Cash'
  if (normalized.includes('card')) return 'Card'
  return method || 'Other'
}

function formatReceiptDate(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return `${value} EAT`
  return `${new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)} EAT`
}

function hashReceipt(value) {
  let hash = 2166136261
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0')
}

function isFinderCell(x, y, originX, originY) {
  const localX = x - originX
  const localY = y - originY
  if (localX < 0 || localX > 6 || localY < 0 || localY > 6) return null
  return localX === 0 || localX === 6 || localY === 0 || localY === 6
    || (localX >= 2 && localX <= 4 && localY >= 2 && localY <= 4)
}

function VerificationMark({ hash }) {
  const seed = Number.parseInt(hash.slice(0, 8), 16) || 1
  const cells = []
  for (let y = 0; y < 21; y += 1) {
    for (let x = 0; x < 21; x += 1) {
      const finder =
        isFinderCell(x, y, 0, 0)
        ?? isFinderCell(x, y, 14, 0)
        ?? isFinderCell(x, y, 0, 14)
      const value = (seed ^ (x * 374761393) ^ (y * 668265263)) >>> 0
      const dark = finder === null ? ((value ^ (value >>> 13)) % 3 !== 0) : finder
      if (dark) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  }

  return (
    <svg className="receipt-verification-code" viewBox="0 0 21 21" role="img" aria-label={`Receipt verification code ${hash}`}>
      <rect width="21" height="21" fill="white" />
      {cells}
    </svg>
  )
}

function buildStandaloneReceiptHtml(data) {
  const rows = data.items.map((item) => `
    <tr>
      <td>${escapeHtml(item.description)}</td>
      <td>${escapeHtml(item.department)}</td>
      <td class="num">${escapeHtml(item.quantity)}</td>
      <td class="num">KES ${currency.format(item.amount)}</td>
    </tr>`).join('')
  const insuranceRow = data.insuranceCovered > 0
    ? `<div class="summary-row"><span>SHA / Insurance Covered</span><strong>KES ${currency.format(data.insuranceCovered)}</strong></div>`
    : ''
  const insuranceTag = data.hasShaCoverage
    ? '<span class="integration-tag">SHA / Insurance claims pathway</span>'
    : ''

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Official Receipt ${escapeHtml(data.receiptNumber)}</title>
<style>
  :root{font-family:Arial,Helvetica,sans-serif;color:#1b2340;background:#f4f7fd}
  *{box-sizing:border-box}
  body{margin:0;padding:24px}
  .actions{max-width:760px;margin:0 auto 12px;text-align:right}
  .actions button{border:0;border-radius:8px;padding:10px 16px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer}
  .receipt{max-width:760px;margin:auto;background:#fff;border:1px solid #e6eaf4;border-radius:14px;padding:32px}
  .heading{text-align:center;border-bottom:2px solid #2563eb;padding-bottom:18px}
  .facility{font-size:20px;font-weight:800}.level{display:inline-block;margin:7px 0;padding:4px 10px;border-radius:999px;background:#eaf1ff;color:#2563eb;font-size:12px;font-weight:700}
  h1{font-size:16px;letter-spacing:.1em;margin:8px 0}.meta,.details,.summary,.footer{display:grid;gap:12px}
  .meta{grid-template-columns:1fr 1fr;padding:16px 0}.stamp{color:#16803c;background:#e7f7ee;border-radius:8px;padding:8px;text-align:center;font-weight:800}
  .details{grid-template-columns:1fr 1fr;border-top:1px solid #e6eaf4;border-bottom:1px solid #e6eaf4;padding:16px 0}
  .label{display:block;color:#6b7491;font-size:10px;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px}
  .method{display:inline-block;background:#eaf1ff;color:#2563eb;padding:4px 9px;border-radius:999px;font-weight:700}
  .integration-tag{display:inline-block;margin:7px 0 0;padding:4px 8px;border-radius:999px;background:#e7f7ee;color:#16803c;font-size:10px;font-weight:700}
  table{width:100%;border-collapse:collapse;margin:18px 0}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #e6eaf4;font-size:13px}th{font-size:10px;color:#6b7491;text-transform:uppercase}.num{text-align:right;font-variant-numeric:tabular-nums}
  .summary{max-width:340px;margin:0 0 0 auto}.summary-row{display:flex;justify-content:space-between;gap:12px}.summary-row.total{border-top:2px solid #1b2340;padding-top:10px;font-size:16px}
  .footer{grid-template-columns:1fr 110px;align-items:end;border-top:1px solid #e6eaf4;margin-top:22px;padding-top:18px;font-size:12px}
  .verification{width:90px;height:90px;display:grid;place-items:center;border:1px solid #e6eaf4;padding:7px}.verification svg{width:100%;height:100%}
  .hash{font-family:monospace;font-size:10px;overflow-wrap:anywhere;color:#6b7491}.note{text-align:center;color:#6b7491;font-size:11px;margin:22px 0 0}
  @page{size:auto;margin:10mm}
  @media print{body{padding:0;background:#fff}.actions{display:none}.receipt{width:100%;max-width:190mm;border:0;border-radius:0;padding:0;margin:0}.heading,.details,.footer{break-inside:avoid}table{break-inside:auto}tr{break-inside:avoid}}
  @media screen and (max-width:560px){body{padding:10px}.receipt{padding:18px}.details{grid-template-columns:1fr}.meta{grid-template-columns:1fr}}
</style>
</head>
<body>
  <div class="actions"><button type="button" onclick="window.print()">Print / Save as PDF</button></div>
  <main class="receipt">
    <header class="heading">
      <div class="facility">${escapeHtml(data.hospitalName)}</div>
      <div class="level">${escapeHtml(data.facilityLevel)}</div>
      <h1>OFFICIAL PAYMENT RECEIPT</h1>
    </header>
    <section class="meta">
      <div><span class="label">Receipt Number</span><strong>${escapeHtml(data.receiptNumber)}</strong></div>
      <div><span class="label">Date &amp; Time</span><strong>${escapeHtml(data.date)}</strong></div>
      <div class="stamp">${escapeHtml(data.status)}</div>
      <div><span class="label">Payment Method</span><span class="method">${escapeHtml(data.method)}</span>${insuranceTag}</div>
    </section>
    <section class="details">
      <div><span class="label">Patient</span><strong>${escapeHtml(data.patientName)}</strong></div>
      <div><span class="label">Patient ID / National ID</span><strong>${escapeHtml(data.patientId)}</strong></div>
      <div><span class="label">Visit / Invoice Number</span><strong>${escapeHtml(data.invoiceNumber)}</strong></div>
      <div><span class="label">Transaction Reference</span><strong>${escapeHtml(data.transactionReference)}</strong></div>
    </section>
    <table><thead><tr><th>Service / Item Description</th><th>Department</th><th class="num">Qty</th><th class="num">Amount (KES)</th></tr></thead><tbody>${rows}</tbody></table>
    <section class="summary">
      <div class="summary-row"><span>Subtotal</span><strong>KES ${currency.format(data.subtotal)}</strong></div>
      ${insuranceRow}
      <div class="summary-row total"><strong>Total Paid (KES)</strong><strong>KES ${currency.format(data.amountPaid)}</strong></div>
    </section>
    <footer class="footer">
      <div><span class="label">Served By</span><strong>${escapeHtml(data.servedBy)}</strong><p class="hash">Verification hash: ${escapeHtml(data.hash)}</p></div>
      <div class="verification">${data.verificationSvg}</div>
    </footer>
    <p class="note">Official electronic receipt. Retain for pharmacy/exit clearance.</p>
  </main>
</body>
</html>`
}

export default function PaymentReceiptModal({ payment, invoice, patient, user, onClose }) {
  const receipt = useMemo(() => {
    if (!payment) return null
    const paidAt = payment.date || payment.payment_date || payment.created_at
    const receiptNumber = payment.receiptNumber || payment.receipt_no
      || createReceiptNumber(payment.id || payment.payment_no, paidAt)
    const items = getReceiptItems(invoice, payment)
    const subtotal = Number(invoice?.total ?? invoice?.total_amount)
    const amountPaid = Number(payment.amount || 0)
    const method = getMethodLabel(payment.method || payment.payment_method)
    const hasShaCoverage = /sha|nhif|insurance/i.test([
      method,
      invoice?.paymentMethod,
      invoice?.payment_method,
      invoice?.insuranceProvider,
      invoice?.insurance_provider,
    ].filter(Boolean).join(' '))
    const rawTransactionReference = payment.transactionRef
      || payment.transaction_ref
      || payment.reference
    const transactionReference = rawTransactionReference
      ? method === 'M-Pesa'
        ? `M-Pesa Ref: ${rawTransactionReference}`
        : String(rawTransactionReference)
      : 'Not provided'
    const balance = Number(invoice?.balance ?? invoice?.balance_due ?? 0)
    const balanceIsKnown = invoice?.balance != null || invoice?.balance_due != null
    const cleared = invoice?.status === 'Paid' || (balanceIsKnown && balance <= 0)
    const hash = hashReceipt(`${receiptNumber}|${payment.invoice || invoice?.id}|${amountPaid}`)
    const patientName = payment.patient || payment.patientName || invoice?.patient
      || patient?.name || patient?.full_name || 'Patient'
    const patientId = invoice?.patientId || invoice?.patient_id
      || payment.patientId || payment.patient_id
      || patient?.patient_no || patient?.national_id || patient?.id || 'Not recorded'
    const facilityLevel = user?.facility_level || user?.facilityLevel || user?.facility?.level
      || user?.facility?.facility_level || 'Facility level not assigned'
    const facilityLabel = typeof facilityLevel === 'number'
      ? `Level ${facilityLevel} Facility`
      : /^Level\s+\d+$/i.test(String(facilityLevel))
        ? `${facilityLevel} Facility`
        : String(facilityLevel)
    const activeFacilityName = user?.hospital_name || 'Health Facility'
    const brandedFacilityName = /^NexaCare(?:\s|$)/i.test(activeFacilityName)
      ? activeFacilityName
      : `NexaCare • ${activeFacilityName}`

    return {
      receiptNumber,
      date: formatReceiptDate(paidAt),
      hospitalName: brandedFacilityName,
      facilityLevel: facilityLabel,
      status: cleared ? 'PAID / CLEARED' : 'PAYMENT RECEIVED',
      patientName,
      patientId,
      invoiceNumber: payment.invoice || payment.invoice_no || invoice?.id || invoice?.invoice_no || 'Not recorded',
      transactionReference,
      method,
      hasShaCoverage,
      items,
      subtotal: Number.isFinite(subtotal) ? subtotal : items.reduce((sum, item) => sum + item.amount, 0),
      insuranceCovered: Number(invoice?.insuranceCovered || invoice?.insurance_covered || 0),
      amountPaid,
      servedBy: [user?.name, user?.staff_id || user?.staffId || user?.id]
        .filter(Boolean)
        .join(' • ') || 'Staff member not recorded',
      hash,
      verificationSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges"><rect width="21" height="21" fill="#fff"/>${Array.from({ length: 21 * 21 }, (_, index) => {
        const x = index % 21
        const y = Math.floor(index / 21)
        const finder = isFinderCell(x, y, 0, 0)
          ?? isFinderCell(x, y, 14, 0)
          ?? isFinderCell(x, y, 0, 14)
        const seed = Number.parseInt(hash.slice(0, 8), 16) || 1
        const value = (seed ^ (x * 374761393) ^ (y * 668265263)) >>> 0
        const dark = finder === null ? ((value ^ (value >>> 13)) % 3 !== 0) : finder
        return dark ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#1b2340"/>` : ''
      }).join('')}</svg>`,
    }
  }, [payment, invoice, patient, user])

  useEffect(() => {
    if (!receipt) return undefined
    document.body.classList.add('printing-receipt')
    return () => document.body.classList.remove('printing-receipt')
  }, [receipt])

  if (!receipt) return null

  const downloadReceipt = () => {
    const blob = new Blob([buildStandaloneReceiptHtml(receipt)], {
      type: 'text/html;charset=utf-8',
    })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    const patientFilename = receipt.patientName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
    link.href = url
    link.download = `Receipt-${receipt.receiptNumber}-${patientFilename || 'Patient'}.html`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="receipt-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="receipt-modal-shell"
        role="dialog"
        aria-modal="true"
        aria-labelledby="official-receipt-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="receipt-modal-actions no-print">
          <strong id="official-receipt-title">Official Hospital Payment Receipt</strong>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
        </div>

        <article className="payment-receipt-print">
          <header className="receipt-heading">
            <div className="receipt-facility-name">{receipt.hospitalName}</div>
            <span className="receipt-level-badge">{receipt.facilityLevel}</span>
            <h1>OFFICIAL PAYMENT RECEIPT</h1>
          </header>

          <section className="receipt-meta-grid">
            <div><span>Receipt Number</span><strong>{receipt.receiptNumber}</strong></div>
            <div><span>Date &amp; Time</span><strong>{receipt.date}</strong></div>
            <div><span>Status</span><strong className="receipt-status-stamp">{receipt.status}</strong></div>
            <div>
              <span>Payment Method</span>
              <strong className="receipt-method-badge">{receipt.method}</strong>
              {receipt.hasShaCoverage && <small className="sha-readiness-tag">SHA / Insurance claims pathway</small>}
            </div>
          </section>

          <section className="receipt-patient-grid">
            <div><span>Patient</span><strong>{receipt.patientName}</strong></div>
            <div><span>Patient ID / National ID</span><strong>{receipt.patientId}</strong></div>
            <div><span>Visit / Invoice Number</span><strong>{receipt.invoiceNumber}</strong></div>
            <div><span>Transaction Reference</span><strong>{receipt.transactionReference}</strong></div>
          </section>

          <div className="receipt-table-wrap">
            <table className="receipt-items-table">
              <thead>
                <tr>
                  <th>Service / Item Description</th>
                  <th>Department</th>
                  <th className="receipt-number-cell">Qty</th>
                  <th className="receipt-number-cell">Amount (KES)</th>
                </tr>
              </thead>
              <tbody>
                {receipt.items.map((item, index) => (
                  <tr key={`${item.description}-${index}`}>
                    <td>{item.description}</td>
                    <td>{item.department}</td>
                    <td className="receipt-number-cell">{item.quantity}</td>
                    <td className="receipt-number-cell">{currency.format(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="receipt-summary">
            <div><span>Subtotal</span><strong>KES {currency.format(receipt.subtotal)}</strong></div>
            {receipt.insuranceCovered > 0 && (
              <div><span>SHA / Insurance Covered</span><strong>KES {currency.format(receipt.insuranceCovered)}</strong></div>
            )}
            <div className="receipt-total-paid"><strong>Total Paid (KES)</strong><strong>KES {currency.format(receipt.amountPaid)}</strong></div>
          </section>

          <footer className="receipt-verification-footer">
            <div className="receipt-served-by">
              <span>Served By</span>
              <strong>{receipt.servedBy}</strong>
              <small>Verification hash: <code>{receipt.hash}</code></small>
            </div>
            <div className="receipt-verification-box">
              <VerificationMark hash={receipt.hash} />
              <small>VERIFY RECEIPT</small>
            </div>
          </footer>
          <p className="receipt-retention-note">Official electronic receipt. Retain for pharmacy/exit clearance.</p>
        </article>

        <div className="receipt-modal-actions receipt-modal-footer no-print">
          <button type="button" className="btn btn-ghost" onClick={downloadReceipt}>Download Receipt</button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
      </div>
    </div>
  )
}
