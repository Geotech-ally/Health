import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { userAPI } from '../services/api'
import { USERS } from '../utils/mockData'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'

function LabTechPageInner() {
  const { toast } = useApp()
  const [labTechs, setLabTechs] = useState([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', role: 'Lab Technician', status: 'Active', dept: 'Laboratory' })

  useEffect(() => { loadLabTechs() }, [])

  const loadLabTechs = async () => {
    try {
      setLoading(true)
      const data = await userAPI.list()
      const list = Array.isArray(data) ? data.filter((u) => u.role === 'Lab Technician') : USERS.filter((u) => u.role === 'Lab Technician')
      setLabTechs(list)
    } catch (err) {
      toast('Failed to fetch lab techs, using local data', 'warn')
      setLabTechs(USERS.filter((u) => u.role === 'Lab Technician'))
      console.error(err)
    } finally { setLoading(false) }
  }

  const resetForm = () => { setForm({ name: '', email: '', role: 'Lab Technician', status: 'Active', dept: 'Laboratory' }); setEditing(null) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return toast('Name and email required', 'err')
    try {
      setLoading(true)
      if (editing) {
        await userAPI.update(editing.id, form)
        setLabTechs((prev) => prev.map((u) => (u.id === editing.id ? { ...u, ...form } : u)))
        toast('Lab tech updated', 'ok')
      } else {
        const newUser = await userAPI.create(form)
        setLabTechs((prev) => [...prev, newUser || { ...form, id: `LT-${Date.now()}` }])
        toast('Lab tech created', 'ok')
      }
      resetForm()
    } catch (err) { toast(err.message || 'Operation failed', 'err'); console.error(err) } finally { setLoading(false) }
  }

  const handleEdit = (u) => { setEditing(u); setForm({ name: u.name, email: u.email, role: u.role || 'Lab Technician', status: u.status || 'Active', dept: u.dept || 'Laboratory' }) }

  const handleDelete = async (u) => { if (!window.confirm(`Delete ${u.name}?`)) return; try { setLoading(true); await userAPI.delete(u.id); setLabTechs((prev) => prev.filter((p) => p.id !== u.id)); toast('Lab tech deleted', 'ok') } catch (err) { toast(err.message || 'Failed to delete', 'err'); console.error(err) } finally { setLoading(false) } }

  return (
    <div className="sec on">
      <div className="ph"><div><h2>Laboratory <span>Team</span></h2><p>{labTechs.length} staff</p></div></div>

      <div className="card mb-1"><div className="card-hd"><h3>{editing ? 'Edit Lab Tech' : 'Add Lab Tech'}</h3></div>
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
        {loading ? <LoadingSpinner label="Loading lab techs…" /> : (
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Dept</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {labTechs.length === 0 ? <tr><td colSpan="5" style={{ textAlign: 'center', padding: 20 }}>No staff found</td></tr> : labTechs.map((p) => (
                  <tr key={p.id}><td>{p.name}</td><td>{p.email}</td><td>{p.dept || '—'}</td><td>{p.status}</td><td style={{ display: 'flex', gap: 8 }}><button className="btn btn-ghost" onClick={() => handleEdit(p)}>Edit</button><button className="btn btn-ghost" onClick={() => handleDelete(p)}>Delete</button></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default function LabTechPage() { return (<ErrorBoundary><LabTechPageInner /></ErrorBoundary>) }
