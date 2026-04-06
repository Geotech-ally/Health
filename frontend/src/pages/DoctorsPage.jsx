import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { userAPI } from '../services/api'
import { USERS } from '../utils/mockData'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'

function DoctorsPageInner() {
  const { toast } = useApp()
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', role: 'Doctor', status: 'Active', dept: '' })

  useEffect(() => {
    loadDoctors()
  }, [])

  const loadDoctors = async () => {
    try {
      setLoading(true)
      const data = await userAPI.list()
      const list = Array.isArray(data) ? data.filter((u) => u.role === 'Doctor') : USERS.filter((u) => u.role === 'Doctor')
      setDoctors(list)
    } catch (err) {
      toast('Failed to fetch doctors from backend, using local data', 'warn')
      setDoctors(USERS.filter((u) => u.role === 'Doctor'))
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setForm({ name: '', email: '', role: 'Doctor', status: 'Active', dept: '' })
    setEditing(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return toast('Name and email required', 'err')
    try {
      setLoading(true)
      if (editing) {
        await userAPI.update(editing.id, form)
        setDoctors((prev) => prev.map((u) => (u.id === editing.id ? { ...u, ...form } : u)))
        toast('Doctor updated', 'ok')
      } else {
        const newUser = await userAPI.create(form)
        setDoctors((prev) => [...prev, newUser || { ...form, id: `D-${Date.now()}` }])
        toast('Doctor created', 'ok')
      }
      resetForm()
    } catch (err) {
      toast(err.message || 'Operation failed', 'err')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (u) => {
    setEditing(u)
    setForm({ name: u.name, email: u.email, role: u.role || 'Doctor', status: u.status || 'Active', dept: u.dept || '' })
  }

  const handleDelete = async (u) => {
    if (!window.confirm(`Delete ${u.name}?`)) return
    try {
      setLoading(true)
      await userAPI.delete(u.id)
      setDoctors((prev) => prev.filter((p) => p.id !== u.id))
      toast('Doctor deleted', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to delete', 'err')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>Doctors <span>Directory</span></h2>
          <p>{doctors.length} doctors</p>
        </div>
      </div>

      <div className="card mb-1">
        <div className="card-hd"><h3>{editing ? 'Edit Doctor' : 'Add Doctor'}</h3></div>
        <div className="card-bd">
          <form onSubmit={handleSubmit}>
            <div className="g2">
              <div className="fld"><label>Name</label><input className="inp" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="fld"><label>Email</label><input type="email" className="inp" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
              <div className="fld"><label>Department</label><input className="inp" value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })} /></div>
              <div className="fld"><label>Status</label><select className="inp" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option><option>Suspended</option></select></div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : editing ? 'Update' : 'Create'}</button>
              {editing && <button type="button" className="btn btn-ghost" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading doctors…" />
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Dept</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {doctors.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: 20 }}>No doctors found</td></tr>
                ) : (
                  doctors.map((d) => (
                    <tr key={d.id}><td>{d.name}</td><td>{d.email}</td><td>{d.dept || '—'}</td><td>{d.status}</td><td style={{ display: 'flex', gap: 8 }}><button className="btn btn-ghost" onClick={() => handleEdit(d)}>Edit</button><button className="btn btn-ghost" onClick={() => handleDelete(d)}>Delete</button></td></tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default function DoctorsPage() {
  return (
    <ErrorBoundary>
      <DoctorsPageInner />
    </ErrorBoundary>
  )
}
