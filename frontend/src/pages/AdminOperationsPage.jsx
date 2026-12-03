import { useEffect, useState } from 'react'

import { useApp } from '../context/AppContext'
import { facilityAPI, referralAPI, userAPI } from '../services/api'
import { FACILITIES, REFERRALS, USERS } from '../utils/mockData'
import GovInteroperabilityPanel from '../components/admin/GovInteroperabilityPanel'

const createEmptyFacility = () => ({
  name: '',
  type: 'Hospital',
  county: '',
  town: '',
  departments: '',
  contactPhone: '',
  contactEmail: '',
  address: '',
})

export default function AdminOperationsPage() {
  const { toast } = useApp()
  const [facilities, setFacilities] = useState(FACILITIES)
  const [referrals, setReferrals] = useState(REFERRALS)
  const [users, setUsers] = useState(USERS)
  const [form, setForm] = useState(createEmptyFacility())
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadAdminData()
  }, [])

  async function loadAdminData() {
    try {
      setLoading(true)
      const [facilityData, referralData, userData] = await Promise.all([
        facilityAPI.list(),
        referralAPI.list(),
        userAPI.list(),
      ])
      setFacilities(Array.isArray(facilityData) && facilityData.length ? facilityData : FACILITIES)
      setReferrals(Array.isArray(referralData) && referralData.length ? referralData : REFERRALS)
      setUsers(Array.isArray(userData) && userData.length ? userData : USERS)
    } catch (err) {
      setFacilities(FACILITIES)
      setReferrals(REFERRALS)
      setUsers(USERS)
      toast('Admin backend unavailable, using local data', 'warn')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateFacility(e) {
    e.preventDefault()

    if (!form.name.trim() || !form.county.trim()) {
      toast('Facility name and county are required', 'err')
      return
    }

    try {
      let createdFacility
      try {
        createdFacility = await facilityAPI.create(form)
      } catch (apiErr) {
        console.warn('Facility create failed, using local mode', apiErr)
      }

      const fallbackFacility = {
        id: `FAC-${Date.now()}`,
        code: `FAC-${Date.now()}`,
        name: form.name.trim(),
        type: form.type,
        county: form.county.trim(),
        town: form.town.trim(),
        departments: String(form.departments || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        contactPhone: form.contactPhone,
        contactEmail: form.contactEmail,
        address: form.address,
        status: 'Active',
      }

      setFacilities((prev) => [createdFacility || fallbackFacility, ...prev])
      setForm(createEmptyFacility())
      toast('Facility registered', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to register facility', 'err')
      console.error(err)
    }
  }

  const activeFacilities = facilities.filter((facility) => facility.status !== 'Inactive').length
  const completionRate = referrals.length
    ? Math.round(
        (referrals.filter((referral) => referral.status === 'Completed').length /
          referrals.length) *
          100,
      )
    : 0
  const activeUsers = users.filter((user) => user.status === 'Active').length
  const departmentsCount = new Set(
    facilities.flatMap((facility) => facility.departments || []),
  ).size

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Admin <span>Centre</span>
          </h2>
          <p>Facilities, departments, role coverage, and operating safeguards</p>
        </div>
      </div>

      <div className="g3">
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Active Facilities</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{activeFacilities}</div>
            <div className="s-chg neu">Facilities available for referral routing</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Departments Configured</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{departmentsCount}</div>
            <div className="s-chg neu">Shared across hospitals, records, lab, and pharmacy</div>
          </div>
        </div>
        <div className="card">
          <div className="card-bd">
            <div className="s-lbl">Referral Completion Rate</div>
            <div className="s-val" style={{ fontSize: '1.6rem' }}>{completionRate}%</div>
            <div className="s-chg neu">Based on current tracked referral cases</div>
          </div>
        </div>
      </div>

      <GovInteroperabilityPanel />

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>Register Facility</h3>
          </div>
          <div className="card-bd">
            <form onSubmit={handleCreateFacility}>
              <div className="fld-row">
                <div className="fld">
                  <label>Facility Name</label>
                  <input
                    className="inp"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Type</label>
                  <select
                    className="inp"
                    value={form.type}
                    onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                  >
                    <option>Hospital</option>
                    <option>Specialist Clinic</option>
                    <option>Referral Centre</option>
                    <option>Laboratory</option>
                    <option>Pharmacy</option>
                    <option>Imaging Centre</option>
                  </select>
                </div>
              </div>
              <div className="fld-row">
                <div className="fld">
                  <label>County</label>
                  <input
                    className="inp"
                    value={form.county}
                    onChange={(e) => setForm((prev) => ({ ...prev, county: e.target.value }))}
                  />
                </div>
                <div className="fld">
                  <label>Town</label>
                  <input
                    className="inp"
                    value={form.town}
                    onChange={(e) => setForm((prev) => ({ ...prev, town: e.target.value }))}
                  />
                </div>
              </div>
              <div className="fld">
                <label>Departments</label>
                <input
                  className="inp"
                  placeholder="Comma-separated"
                  value={form.departments}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, departments: e.target.value }))
                  }
                />
              </div>
              <div className="fld-row">
                <div className="fld">
                  <label>Contact Phone</label>
                  <input
                    className="inp"
                    value={form.contactPhone}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, contactPhone: e.target.value }))
                    }
                  />
                </div>
                <div className="fld">
                  <label>Contact Email</label>
                  <input
                    type="email"
                    className="inp"
                    value={form.contactEmail}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, contactEmail: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="fld">
                <label>Address</label>
                <textarea
                  className="inp"
                  value={form.address}
                  onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Save Facility
              </button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>Operations Snapshot</h3>
          </div>
          <div className="card-bd">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)',
                  padding: 12,
                  background: 'var(--bg-3)',
                }}
              >
                <strong>Role Coverage</strong>
                <p style={{ color: 'var(--text-2)', marginTop: 6 }}>
                  {activeUsers} active accounts across doctor, records, laboratory,
                  pharmacy, and patient roles.
                </p>
              </div>
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)',
                  padding: 12,
                  background: 'var(--bg-3)',
                }}
              >
                <strong>Security & Backup</strong>
                <p style={{ color: 'var(--text-2)', marginTop: 6 }}>
                  Enforce strong passwords, review user activity, and keep scheduled
                  backups verified before large admin changes.
                </p>
              </div>
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-sm)',
                  padding: 12,
                  background: 'var(--bg-3)',
                }}
              >
                <strong>Referral Network</strong>
                <p style={{ color: 'var(--text-2)', marginTop: 6 }}>
                  Keep destination facilities current so doctors can route cases
                  without leaving the system.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-hd">
          <h3>Registered Facilities</h3>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Type</th>
                <th>Location</th>
                <th>Departments</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    Loading facilities…
                  </td>
                </tr>
              ) : facilities.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>
                    No facilities registered
                  </td>
                </tr>
              ) : (
                facilities.map((facility) => (
                  <tr key={facility.id}>
                    <td>
                      <code>{facility.code || facility.id}</code>
                    </td>
                    <td>{facility.name}</td>
                    <td>{facility.type}</td>
                    <td>
                      {[facility.town, facility.county].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td>{(facility.departments || []).join(', ') || '—'}</td>
                    <td>
                      <span
                        className={
                          facility.status === 'Inactive' ? 'badge br' : 'badge bg'
                        }
                      >
                        {facility.status || 'Active'}
                      </span>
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
