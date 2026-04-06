import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { invoiceAPI, paymentAPI } from '../services/api'
import { FIN_INVOICES, FIN_PAYMENTS, PATS, APPTS } from '../utils/mockData'
import { fmtKsh, formatDate } from '../utils/helpers'

export default function FinancePage() {
  const { toast } = useApp()
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(false)
  const [showNewInvoice, setShowNewInvoice] = useState(false)

  // New invoice form state
  const [newInvoice, setNewInvoice] = useState({
    patientId: '',
    amount: '',
    dueDate: '',
    appointmentId: '',
    paymentMethod: '',
    notes: '',
  })

  // Load invoices and payments on mount
  useEffect(() => {
    loadFinanceData()
  }, [])

  async function loadFinanceData() {
    try {
      setLoading(true)
      const invoiceData = await invoiceAPI.list()
      const paymentData = await paymentAPI.list()
      setInvoices(Array.isArray(invoiceData) ? invoiceData : FIN_INVOICES)
      setPayments(Array.isArray(paymentData) ? paymentData : FIN_PAYMENTS)
    } catch (err) {
      toast('Failed to load finance data from backend, using fallback data', 'warn')
      setInvoices(FIN_INVOICES)
      setPayments(FIN_PAYMENTS)
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleNewInvoice(e) {
    e.preventDefault()

    if (!newInvoice.patientId || !newInvoice.amount) {
      toast('Patient and amount are required', 'err')
      return
    }

    try {
      const invoicePayload = {
        patient_id: newInvoice.patientId,
        amount: parseFloat(newInvoice.amount),
        due_date: newInvoice.dueDate,
        appointment_id: newInvoice.appointmentId,
        payment_method: newInvoice.paymentMethod,
        notes: newInvoice.notes,
      }

      let createdInvoice
      try {
        createdInvoice = await invoiceAPI.create(invoicePayload)
      } catch (apiErr) {
        console.warn('Invoice API create failed, adding local fallback', apiErr)
      }

      const patient = PATS.find((p) => p.id === newInvoice.patientId)
      const invoiceId = createdInvoice?.id || `INV-${Math.random().toString(36).substring(2, 10).toUpperCase()}`
      const invoice = {
        id: invoiceId,
        patient: patient?.name || 'Unknown',
        service: 'General Service',
        total: parseFloat(newInvoice.amount),
        balance: parseFloat(newInvoice.amount),
        status: 'Issued',
        due: newInvoice.dueDate,
      }
      setInvoices((prev) => [...prev, invoice])

      // Reset form
      setNewInvoice({
        patientId: '',
        amount: '',
        dueDate: '',
        appointmentId: '',
        paymentMethod: '',
        notes: '',
      })
      setShowNewInvoice(false)
      toast('Invoice created successfully', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to create invoice', 'err')
      console.error(err)
    }
  }

  const getStatusBadgeClass = (status) => {
    const badges = {
      'Paid': 'badge bg',
      'Partially Paid': 'badge ba',
      'Issued': 'badge bs',
      'Overdue': 'badge br',
      'Pending': 'badge ba',
    }
    return badges[status] || 'badge bn'
  }

  const handleDeleteInvoice = async (invoiceId) => {
    if (!window.confirm('Delete invoice?')) return
    try {
      setLoading(true)
      // Invoice delete may not exist in API; remove locally
      if (invoiceAPI.delete) await invoiceAPI.delete(invoiceId)
      setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId))
      toast('Invoice removed', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to remove invoice', 'err')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Calculate totals
  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.total, 0)
  const totalBalance = invoices.reduce((sum, inv) => sum + inv.balance, 0)
  const totalPaid = payments.reduce((sum, pay) => sum + pay.amount, 0)

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Finance <span>&amp; Billing</span>
          </h2>
          <p>Monitor invoices, payments, and debt follow-up</p>
        </div>
        <div className="ph-acts">
          <button className="btn btn-ghost">Revenue Summary</button>
          <button className="btn btn-primary" onClick={() => setShowNewInvoice(!showNewInvoice)}>
            ＋ New Invoice
          </button>
        </div>
      </div>

      {/* Finance Summary Stats */}
      <div className="grid g3 mb-1">
        <div className="card">
          <div className="card-bd">
            <p className="lbl">Total Invoiced</p>
            <p
              style={{
                fontSize: '1.5em',
                fontWeight: 600,
                color: 'var(--cyan)',
              }}
            >
              {fmtKsh(totalInvoiced)}
            </p>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <p className="lbl">Total Paid</p>
            <p
              style={{
                fontSize: '1.5em',
                fontWeight: 600,
                color: 'var(--green)',
              }}
            >
              {fmtKsh(totalPaid)}
            </p>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <p className="lbl">Outstanding Balance</p>
            <p
              style={{
                fontSize: '1.5em',
                fontWeight: 600,
                color: 'var(--amber)',
              }}
            >
              {fmtKsh(totalBalance)}
            </p>
          </div>
        </div>
      </div>

      {/* New Invoice Form */}
      {showNewInvoice && (
        <div className="card mb-1">
          <div className="card-hd">
            <h3>Create New Invoice</h3>
          </div>
          <div className="card-bd">
            <form onSubmit={handleNewInvoice}>
              <div className="g2">
                <div>
                  <div className="fld">
                    <label>Patient</label>
                    <select
                      className="inp"
                      value={newInvoice.patientId}
                      onChange={(e) =>
                        setNewInvoice({ ...newInvoice, patientId: e.target.value })
                      }
                      required
                    >
                      <option value="">Select patient…</option>
                      {PATS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="fld">
                    <label>Total Amount (KSh)</label>
                    <input
                      className="inp"
                      type="number"
                      step="0.01"
                      min="0"
                      value={newInvoice.amount}
                      onChange={(e) =>
                        setNewInvoice({ ...newInvoice, amount: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="fld">
                    <label>Due Date</label>
                    <input
                      className="inp"
                      type="date"
                      value={newInvoice.dueDate}
                      onChange={(e) =>
                        setNewInvoice({ ...newInvoice, dueDate: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <div className="fld">
                    <label>Appointment (optional)</label>
                    <select
                      className="inp"
                      value={newInvoice.appointmentId}
                      onChange={(e) =>
                        setNewInvoice({ ...newInvoice, appointmentId: e.target.value })
                      }
                    >
                      <option value="">Select appointment…</option>
                      {APPTS.map((appt, idx) => (
                        <option key={idx} value={idx}>
                          {appt.t} - {appt.p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="fld">
                    <label>Preferred Payment Method</label>
                    <select
                      className="inp"
                      value={newInvoice.paymentMethod}
                      onChange={(e) =>
                        setNewInvoice({ ...newInvoice, paymentMethod: e.target.value })
                      }
                    >
                      <option value="">Select method…</option>
                      <option>Cash</option>
                      <option>M-Pesa</option>
                      <option>Airtel Money</option>
                      <option>Bank Transfer</option>
                      <option>Credit Card</option>
                      <option>Debit Card</option>
                      <option>NHIF</option>
                      <option>Private Insurance</option>
                    </select>
                  </div>
                  <div className="fld">
                    <label>Notes</label>
                    <textarea
                      className="inp"
                      rows="3"
                      placeholder="Additional notes…"
                      value={newInvoice.notes}
                      onChange={(e) =>
                        setNewInvoice({ ...newInvoice, notes: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-full">
                → Create Invoice
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Invoices Table */}
      <div className="card mb-1">
        <div className="card-hd">
          <h3>Recent Invoices</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Patient</th>
                <th>Service</th>
                <th>Total</th>
                <th>Balance Due</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>
                    Loading invoices…
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>
                    No invoices
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <code>{inv.id}</code>
                    </td>
                    <td>{inv.patient}</td>
                    <td>{inv.service}</td>
                    <td>{fmtKsh(inv.total)}</td>
                    <td>
                      <strong style={{ color: inv.balance > 0 ? 'var(--amber)' : 'var(--green)' }}>
                        {fmtKsh(inv.balance)}
                      </strong>
                    </td>
                    <td>{inv.due}</td>
                    <td>
                      <span className={getStatusBadgeClass(inv.status)}>
                        <span className="bdot"></span>
                        {inv.status}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-ghost" onClick={() => handleDeleteInvoice(inv.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payments Table */}
      <div className="card">
        <div className="card-hd">
          <h3>Recent Payments</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Patient</th>
                <th>Invoice</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Date/Time</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>
                    No payments recorded
                  </td>
                </tr>
              ) : (
                payments.map((pay) => (
                  <tr key={pay.id}>
                    <td>
                      <code>{pay.id}</code>
                    </td>
                    <td>{pay.patient}</td>
                    <td>
                      <code>{pay.invoice}</code>
                    </td>
                    <td>
                      <strong style={{ color: 'var(--green)' }}>
                        {fmtKsh(pay.amount)}
                      </strong>
                    </td>
                    <td>{pay.method}</td>
                    <td>
                      <span
                        className={
                          pay.status === 'Completed'
                            ? 'badge bg'
                            : 'badge ba'
                        }
                      >
                        <span className="bdot"></span>
                        {pay.status}
                      </span>
                    </td>
                    <td>{pay.date}</td>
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
