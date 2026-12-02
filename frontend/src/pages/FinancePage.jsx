import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { invoiceAPI, paymentAPI, patientAPI, referralAPI, prescriptionAPI, labRequestAPI, appointmentAPI, drugAPI } from '../services/api'
import { FIN_INVOICES, FIN_PAYMENTS, PATS, PRESCRIPTIONS, LAB_REQUESTS, DRUGS, REFERRALS } from '../utils/mockData'
import { fmtKsh, formatDate } from '../utils/helpers'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'
import PaymentReceiptModal, { createReceiptNumber } from '../components/finance/PaymentReceiptModal'

const statusClass = {
  Paid: 'badge bg',
  'Partially Paid': 'badge ba',
  Issued: 'badge bs',
  Overdue: 'badge br',
  Pending: 'badge ba',
}

const paymentMethods = [
  { value: 'cash', label: 'Cash' },
  { value: 'mpesa', label: 'M-Pesa' },
  { value: 'airtel', label: 'Airtel Money' },
  { value: 'bank', label: 'Bank Transfer' },
  { value: 'card', label: 'Card (Credit/Debit)' },
  { value: 'nhif', label: 'NHIF/SHA' },
  { value: 'insurance', label: 'Private Insurance' },
]

const serviceTypes = [
  { value: 'consultation', label: 'Consultation', price: 500 },
  { value: 'followup', label: 'Follow-up Visit', price: 300 },
  { value: 'lab_basic', label: 'Lab Test (Basic)', price: 800 },
  { value: 'lab_standard', label: 'Lab Test (Standard)', price: 1500 },
  { value: 'lab_advanced', label: 'Lab Test (Advanced)', price: 3500 },
  { value: 'procedure', label: 'Procedure', price: 2000 },
  { value: 'drugs', label: 'Medication', price: 0 },
  { value: 'other', label: 'Other', price: 0 },
]

const isShaInsurance = (value) => /sha|nhif|insurance/i.test(String(value || ''))

function FinancePageInner({ defaultView = 'billing' }) {
  const { user, toast } = useApp()
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [patients, setPatients] = useState([])
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState(defaultView)
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [showNewInvoice, setShowNewInvoice] = useState(false)
  const [showPayment, setShowPayment] = useState(false)
  const [receiptData, setReceiptData] = useState(null)
  const [reportPeriod, setReportPeriod] = useState('daily')
  
  const [billingForm, setBillingForm] = useState({
    patientId: '',
    services: [],
    notes: '',
    paymentMethod: '',
    insuranceProvider: '',
    insuranceNumber: '',
  })
  
  const [paymentForm, setPaymentForm] = useState({
    invoiceId: '',
    amount: '',
    method: 'cash',
    transactionRef: '',
    notes: '',
  })

  useEffect(() => {
    loadFinanceData()
  }, [])

  async function loadFinanceData() {
    try {
      setLoading(true)
      const [invData, payData, patData, refData] = await Promise.all([
        invoiceAPI.list(),
        paymentAPI.list(),
        patientAPI.list(),
        referralAPI.list(),
      ])
      setInvoices(Array.isArray(invData) ? invData : FIN_INVOICES)
      setPayments(Array.isArray(payData) ? payData : FIN_PAYMENTS)
      setPatients(Array.isArray(patData) ? patData : PATS)
      setReferrals(Array.isArray(refData) ? refData : REFERRALS)
    } catch (err) {
      setInvoices(FIN_INVOICES)
      setPayments(FIN_PAYMENTS)
      setPatients(PATS)
      setReferrals(REFERRALS)
      toast('Backend unavailable, using local data', 'warn')
    } finally {
      setLoading(false)
    }
  }

  function addService(service) {
    const existing = billingForm.services.find(s => s.type === service.type)
    if (existing) {
      setBillingForm({
        ...billingForm,
        services: billingForm.services.map(s => 
          s.type === service.type ? { ...s, quantity: s.quantity + 1 } : s
        )
      })
    } else {
      setBillingForm({
        ...billingForm,
        services: [...billingForm.services, { ...service, quantity: 1 }]
      })
    }
  }

  function removeService(index) {
    setBillingForm({
      ...billingForm,
      services: billingForm.services.filter((_, i) => i !== index)
    })
  }

  function calculateTotal() {
    return billingForm.services.reduce((sum, s) => sum + (s.price * s.quantity), 0)
  }

  async function handleCreateInvoice(e) {
    e.preventDefault()
    if (!billingForm.patientId || billingForm.services.length === 0) {
      toast('Select patient and at least one service', 'err')
      return
    }

    const patient = patients.find(p => p.id === billingForm.patientId)
    const total = calculateTotal()

    try {
      let created
      try {
        created = await invoiceAPI.create({
          patient_id: billingForm.patientId,
          amount: total,
          notes: JSON.stringify(billingForm.services),
        })
      } catch (apiErr) {
        console.warn('Invoice create failed', apiErr)
      }

      const invoice = {
        id: created?.id || `INV-${Date.now()}`,
        patient: patient?.name || billingForm.patientId,
        patientId: billingForm.patientId,
        services: billingForm.services,
        total: total,
        balance: total,
        status: 'Issued',
        paymentMethod: billingForm.paymentMethod,
        insuranceProvider: billingForm.insuranceProvider,
        insuranceNumber: billingForm.insuranceNumber,
        createdAt: new Date().toLocaleString('en-GB'),
        referred: null,
      }

      setInvoices(prev => [invoice, ...prev])
      setBillingForm({
        patientId: '',
        services: [],
        notes: '',
        paymentMethod: '',
        insuranceProvider: '',
        insuranceNumber: '',
      })
      setShowNewInvoice(false)
      toast(`Invoice created: ${fmtKsh(total)}`, 'ok')
    } catch (err) {
      toast(err.message || 'Failed to create invoice', 'err')
    }
  }

  async function handleRecordPayment(e) {
    e.preventDefault()
    if (!paymentForm.invoiceId || !paymentForm.amount) {
      toast('Invoice and amount required', 'err')
      return
    }

    const invoice = invoices.find(inv => inv.id === paymentForm.invoiceId)
    const amount = parseFloat(paymentForm.amount)

    try {
      let created
      try {
        created = await paymentAPI.create({
          invoice_id: paymentForm.invoiceId,
          amount: amount,
          method: paymentForm.method,
          transaction_ref: paymentForm.transactionRef,
          notes: paymentForm.notes,
        })
      } catch (apiErr) {
        console.warn('Payment create failed', apiErr)
      }

      const payment = {
        id: created?.id || `PAY-${Date.now()}`,
        patient: invoice?.patient || paymentForm.invoiceId,
        invoice: paymentForm.invoiceId,
        amount: amount,
        method: paymentForm.method,
        transactionRef: paymentForm.transactionRef,
        status: 'Completed',
        date: new Date().toISOString(),
      }
      payment.receiptNumber = createReceiptNumber(payment.id, payment.date)

      setPayments(prev => [payment, ...prev])
      
      const newBalance = Math.max(0, Number(invoice?.balance || amount) - amount)
      const updatedInvoice = invoice
        ? { ...invoice, balance: newBalance, status: newBalance === 0 ? 'Paid' : 'Partially Paid' }
        : null
      setInvoices(prev => prev.map(inv => 
        inv.id === paymentForm.invoiceId 
          ? updatedInvoice
          : inv
      ))

      setPaymentForm({
        invoiceId: '',
        amount: '',
        method: 'cash',
        transactionRef: '',
        notes: '',
      })
      setShowPayment(false)
      setReceiptData({
        payment,
        invoice: updatedInvoice,
        patient: patients.find((item) =>
          item.id === invoice?.patientId || item.name === payment.patient,
        ),
      })
      toast(`Payment of ${fmtKsh(amount)} recorded`, 'ok')
    } catch (err) {
      toast(err.message || 'Failed to record payment', 'err')
    }
  }

  function handleSelectInvoiceForPayment(invoice) {
    setSelectedInvoice(invoice)
    setPaymentForm({
      ...paymentForm,
      invoiceId: invoice.id,
      amount: invoice.balance.toString(),
    })
    setShowPayment(true)
  }

  function getReferralBilling(patientId) {
    return referrals.filter(r => 
      r.patientId === patientId && r.status !== 'Completed'
    )
  }

  function generateReceipt(payment) {
    const invoice = invoices.find(inv => inv.id === payment.invoice)
    const patient = patients.find((item) =>
      item.id === invoice?.patientId || item.name === payment.patient,
    )
    setReceiptData({ payment, invoice, patient })
  }

  const pendingInvoices = invoices.filter(i => i.status === 'Issued' || i.status === 'Pending')
  const paidInvoices = invoices.filter(i => i.status === 'Paid' || i.status === 'Partially Paid')
  const totalInvoiced = invoices.reduce((sum, i) => sum + i.total, 0)
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0)
  const totalOutstanding = invoices.reduce((sum, i) => sum + i.balance, 0)

  const referredPatients = [...new Set(referrals.filter(r => r.status === 'Pending').map(r => r.patientId))]

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>Finance <span>& Billing</span></h2>
          <p>{pendingInvoices.length} pending · {fmtKsh(totalOutstanding)} outstanding</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Total Invoiced</div>
            <div className="s-val" style={{ color: 'var(--cyan)' }}>{fmtKsh(totalInvoiced)}</div>
            <div className="s-chg neu">All time</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Total Collected</div>
            <div className="s-val" style={{ color: 'var(--green)' }}>{fmtKsh(totalPaid)}</div>
            <div className="s-chg neu">All payments</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Outstanding</div>
            <div className="s-val" style={{ color: 'var(--amber)' }}>{fmtKsh(totalOutstanding)}</div>
            <div className="s-chg neu">Pending bills</div>
          </div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Billing</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'billing' ? 'active' : ''}`}
                  onClick={() => setView('billing')}
                >
                  New Bill
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'collection' ? 'active' : ''}`}
                  onClick={() => setView('collection')}
                >
                  Collect
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'referral' ? 'active' : ''}`}
                  onClick={() => setView('referral')}
                >
                  Referrals
                </button>
                <button 
                  className={`btn btn-ghost btn-sm ${view === 'reports' ? 'active' : ''}`}
                  onClick={() => setView('reports')}
                >
                  Reports
                </button>
              </div>
            </div>
          </div>
          <div className="card-bd">
            {loading ? <LoadingSpinner label="Loading..." /> : view === 'billing' ? (
              <form onSubmit={handleCreateInvoice}>
                <div className="fld">
                  <label>Patient</label>
                  <select
                    className="inp"
                    value={billingForm.patientId}
                    onChange={(e) => setBillingForm({ ...billingForm, patientId: e.target.value })}
                  >
                    <option value="">Select patient...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.patient_id})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ marginBottom: 8, display: 'block' }}>Services</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {serviceTypes.map(s => (
                      <button
                        key={s.value}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => addService(s)}
                      >
                        {s.label} {s.price > 0 ? `(${fmtKsh(s.price)})` : ''}
                      </button>
                    ))}
                  </div>
                </div>

                {billingForm.services.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <label>Selected Services</label>
                    {billingForm.services.map((s, idx) => (
                      <div key={idx} style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '8px 12px',
                        background: 'var(--bg-3)',
                        borderRadius: 'var(--r-sm)',
                        marginBottom: 6,
                      }}>
                        <span>{s.label} x{s.quantity}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span>{fmtKsh(s.price * s.quantity)}</span>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeService(idx)}>×</button>
                        </div>
                      </div>
                    ))}
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 8 }}>
                      <strong>Total: {fmtKsh(calculateTotal())}</strong>
                    </div>
                  </div>
                )}

                <div className="fld">
                  <label>Payment Method</label>
                  <select
                    className="inp"
                    value={billingForm.paymentMethod}
                    onChange={(e) => setBillingForm({ ...billingForm, paymentMethod: e.target.value })}
                  >
                    <option value="">Select method...</option>
                    {paymentMethods.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>

                {(billingForm.paymentMethod === 'nhif' || billingForm.paymentMethod === 'insurance') && (
                  <div className="fld-row">
                    <div className="fld">
                      <label>Insurance Provider</label>
                      <input
                        className="inp"
                        placeholder="e.g., NHIF, Jubilee, etc."
                        value={billingForm.insuranceProvider}
                        onChange={(e) => setBillingForm({ ...billingForm, insuranceProvider: e.target.value })}
                      />
                    </div>
                    <div className="fld">
                      <label>Policy/Member No.</label>
                      <input
                        className="inp"
                        placeholder="Policy number"
                        value={billingForm.insuranceNumber}
                        onChange={(e) => setBillingForm({ ...billingForm, insuranceNumber: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                <div className="fld">
                  <label>Notes</label>
                  <textarea
                    className="inp"
                    placeholder="Additional notes"
                    value={billingForm.notes}
                    onChange={(e) => setBillingForm({ ...billingForm, notes: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-full" disabled={billingForm.services.length === 0}>
                  Generate Invoice
                </button>
              </form>
            ) : view === 'collection' ? (
              <form onSubmit={handleRecordPayment}>
                <div className="fld">
                  <label>Select Invoice</label>
                  <select
                    className="inp"
                    value={paymentForm.invoiceId}
                    onChange={(e) => {
                      const inv = invoices.find(i => i.id === e.target.value)
                      setPaymentForm({ 
                        ...paymentForm, 
                        invoiceId: e.target.value,
                        amount: inv ? inv.balance.toString() : ''
                      })
                    }}
                  >
                    <option value="">Select invoice...</option>
                    {pendingInvoices.map(inv => (
                      <option key={inv.id} value={inv.id}>
                        {inv.id} - {inv.patient} ({fmtKsh(inv.balance)} due)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fld">
                  <label>Amount</label>
                  <input
                    type="number"
                    className="inp"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  />
                </div>

                <div className="fld">
                  <label>Payment Method</label>
                  <select
                    className="inp"
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                  >
                    {paymentMethods.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>

                <div className="fld">
                  <label>Transaction Ref (Optional)</label>
                  <input
                    className="inp"
                    placeholder="M-Pesa code, transaction ID"
                    value={paymentForm.transactionRef}
                    onChange={(e) => setPaymentForm({ ...paymentForm, transactionRef: e.target.value })}
                  />
                </div>

                <div className="fld">
                  <label>Notes</label>
                  <textarea
                    className="inp"
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-full">
                  Record Payment
                </button>
              </form>
            ) : view === 'referral' ? (
              <div>
                {referredPatients.length === 0 ? (
                  <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 30 }}>
                    No referrals requiring billing
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {referrals.filter(r => r.status !== 'Completed').map(ref => (
                      <div key={ref.id} style={{ 
                        background: 'var(--bg-3)', 
                        padding: 14, 
                        borderRadius: 'var(--r-sm)' 
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <strong>{ref.patientName}</strong>
                          <span className={statusClass[ref.status]}>{ref.status}</span>
                        </div>
                        <div style={{ fontSize: '.85rem', color: 'var(--text-2)' }}>
                          From: {ref.referringFacility} → To: {ref.toFacilityName}
                        </div>
                        <div style={{ fontSize: '.8rem', color: 'var(--text-3)', marginTop: 4 }}>
                          Reason: {ref.reason}
                        </div>
                        <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                          <button 
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setBillingForm({
                                ...billingForm,
                                patientId: ref.patientId,
                                services: [{ label: 'Referral Consultation', type: 'referral', quantity: 1, price: 500 }],
                                notes: `Referred from ${ref.referringFacility} - ${ref.reason}`,
                              })
                              setView('billing')
                            }}
                          >
                            Create Bill
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : view === 'reports' ? (
              <div>
                <div className="fld">
                  <label>Report Period</label>
                  <select
                    className="inp"
                    value={reportPeriod}
                    onChange={(e) => setReportPeriod(e.target.value)}
                  >
                    <option value="daily">Daily Report</option>
                    <option value="weekly">Weekly Report</option>
                    <option value="monthly">Monthly Report</option>
                  </select>
                </div>

                <div style={{ background: 'var(--bg-3)', padding: 16, borderRadius: 'var(--r-sm)', marginTop: 16 }}>
                  <h4 style={{ marginBottom: 12 }}>Financial Summary - {reportPeriod}</h4>
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Total Invoiced:</span>
                      <strong>{fmtKsh(totalInvoiced)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Total Collected:</span>
                      <strong style={{ color: 'var(--green)' }}>{fmtKsh(totalPaid)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Outstanding:</span>
                      <strong style={{ color: 'var(--amber)' }}>{fmtKsh(totalOutstanding)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Pending Invoices:</span>
                      <strong>{pendingInvoices.length}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Paid Invoices:</span>
                      <strong>{paidInvoices.length}</strong>
                    </div>
                  </div>
                </div>

                <button className="btn btn-primary btn-full" style={{ marginTop: 16 }} onClick={() => window.print()}>
                  Print Report
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>Pending Bills</h3>
          </div>
          <div className="card-bd">
            {loading ? <LoadingSpinner label="Loading..." /> : pendingInvoices.length === 0 ? (
              <p style={{ color: 'var(--text-3)', textAlign: 'center', padding: 20 }}>No pending bills</p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {pendingInvoices.slice(0, 8).map(inv => (
                  <div key={inv.id} style={{ 
                    border: '1px solid var(--border)', 
                    borderRadius: 'var(--r-sm)', 
                    padding: 12, 
                    background: 'var(--bg-3)' 
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{inv.id}</strong>
                      <span className={statusClass[inv.status]}>{inv.status}</span>
                    </div>
                    <div style={{ fontSize: '.85rem' }}>{inv.patient}</div>
                    {isShaInsurance(inv.paymentMethod || inv.payment_method || inv.insuranceProvider || inv.insurance_provider) && (
                      <span className="sha-readiness-tag" title="SHA / Insurance eligibility and claims pathway">
                        SHA / Insurance pathway
                      </span>
                    )}
                    <div style={{ fontSize: '.85rem', color: 'var(--amber)', marginTop: 4 }}>
                      Balance: {fmtKsh(inv.balance)}
                    </div>
                    <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                      <button 
                        className="btn btn-primary btn-sm"
                        onClick={() => handleSelectInvoiceForPayment(inv)}
                      >
                        Record Payment
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Payment History</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Receipt No.</th>
                <th>Patient</th>
                <th>Invoice</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: 20 }}>Loading...</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: 20 }}>No payments</td></tr>
              ) : (
                payments.slice(0, 15).map(pay => (
                  <tr key={pay.id}>
                    <td><code>{pay.receiptNumber || createReceiptNumber(pay.id, pay.date)}</code></td>
                    <td>{pay.patient}</td>
                    <td>{pay.invoice}</td>
                    <td><strong style={{ color: 'var(--green)' }}>{fmtKsh(pay.amount)}</strong></td>
                    <td>
                      {pay.method}
                      {isShaInsurance(pay.method || pay.payment_method) && (
                        <span className="sha-readiness-tag" title="SHA / Insurance eligibility and claims pathway">
                          SHA / Insurance
                        </span>
                      )}
                    </td>
                    <td>{pay.date}</td>
                    <td>
                      {String(pay.status).toLowerCase() === 'completed' && (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => generateReceipt(pay)}>
                          Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {receiptData && (
        <PaymentReceiptModal
          {...receiptData}
          user={user}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  )
}

export default function FinancePage({ defaultView = 'billing' }) {
  return (
    <ErrorBoundary>
      <FinancePageInner defaultView={defaultView} />
    </ErrorBoundary>
  )
}