import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { userAPI } from '../services/api'
import { USERS } from '../utils/mockData'
import { USER_ROLES } from '../utils/constants'
import ErrorBoundary from '../components/common/ErrorBoundary'
import LoadingSpinner from '../components/common/LoadingSpinner'

function UserManagementPageInner() {
  const { toast } = useApp()
  const [users, setUsers] = useState(USERS)
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', role: 'Patient', status: 'Active', dept: '' })

  useEffect(() => { loadUsers() }, [])

  const loadUsers = async () => {
    try {
      setLoading(true)
      const data = await userAPI.list()
      setUsers(data)
      setLoading(false)
    } catch (err) {
      toast('Failed to fetch users from backend, using local data', 'warn')
      setUsers(USERS)
      setLoading(false)
    }
  }

  const resetForm = () => { setForm({ name: '', email: '', role: 'Patient', status: 'Active', dept: '' }); setEditing(null) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) { toast('Name and email are required', 'err'); return }
    try {
      setLoading(true)
      if (editing) {
        await userAPI.update(editing.id, form)
        const updated = users.map((u) => (u.id === editing.id ? { ...u, ...form } : u))
        setUsers(updated)
        toast('User updated', 'ok')
      } else {
        const newUser = await userAPI.create(form)
        setUsers((prev) => [...prev, newUser || { ...form, id: `U-${Date.now()}` }])
        toast('User created', 'ok')
      }
      resetForm()
    } catch (err) {
      toast(err.message || 'User operation failed', 'err')
      console.error(err)
    } finally { setLoading(false) }
  }

  const handleEdit = (user) => { setEditing(user); setForm({ name: user.name, email: user.email, role: user.role, status: user.status, dept: user.dept || '' }) }

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete user ${user.name}?`)) return
    try { setLoading(true); await userAPI.delete(user.id); setUsers((prev) => prev.filter((u) => u.id !== user.id)); toast('User deleted', 'ok') } catch (err) { toast(err.message || 'Failed to delete user', 'err'); console.error(err) } finally { setLoading(false) }
  }

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>User <span>Management</span></h2>
          <p>Admin-level user CRUD operations</p>
        </div>
      </div>

      <div className="card mb-1">
        <div className="card-hd"><h3>{editing ? 'Edit User' : 'Create User'}</h3></div>
        <div className="card-bd">
          <form onSubmit={handleSubmit}>
            <div className="g2">
              <div className="fld"><label>Name</label><input className="inp" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="fld"><label>Email</label><input type="email" className="inp" name="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
              <div className="fld"><label>Role</label><select className="inp" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{USER_ROLES.map((role) => (<option key={role}>{role}</option>))}</select></div>
              <div className="fld"><label>Status</label><select className="inp" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option><option>Suspended</option></select></div>
              <div className="fld"><label>Department</label><input className="inp" name="dept" value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })} /></div>
            </div>
            <p style={{ color: 'var(--text-3)', fontSize: '.78rem', marginTop: 12 }}>
              Roles drive access to doctor, records, laboratory, pharmacy, admin, and patient workflows.
            </p>
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : editing ? 'Update User' : 'Create User'}</button>
              {editing && (<button type="button" className="btn btn-ghost" onClick={resetForm}>Cancel</button>)}
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Department</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6"><LoadingSpinner label="Loading users…" /></td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>No users found</td></tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}> 
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td>{user.status}</td>
                    <td>{user.dept || '—'}</td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-ghost" onClick={() => handleEdit(user)}>Edit</button>
                      <button className="btn btn-ghost" onClick={() => handleDelete(user)}>Delete</button>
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

export default function UserManagementPage() { return (<ErrorBoundary><UserManagementPageInner /></ErrorBoundary>) }
