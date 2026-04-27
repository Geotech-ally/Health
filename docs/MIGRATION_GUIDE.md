# NexaCare HMS - React Migration Guide

## Overview

This React migration preserves your existing HTML, CSS, and JavaScript business logic while converting to React. The project uses **Vite** for fast development and **Context API** for state management.

## Project Structure

```
frontend-react/
├── index.html                    # Entry HTML
├── package.json
├── vite.config.js
├── src/
│   ├── main.jsx                 # React entry point
│   ├── App.jsx                  # Root component
│   ├── context/
│   │   └── AppContext.jsx       # Global state (replaces vanilla JS 'S' object)
│   ├── services/
│   │   └── api.js               # API calls (preserved from apiFetch)
│   ├── components/
│   │   ├── Toast.jsx             # Notifications
│   │   ├── AuthBox.jsx           # Login/Register form
│   │   ├── Sidebar.jsx           # Navigation
│   │   └── Topbar.jsx            # Top navigation bar
│   ├── pages/
│   │   ├── AuthPage.jsx          # Login/Register page
│   │   ├── AppPage.jsx           # Main app layout
│   │   └── Dashboard.jsx         # Dashboard page
│   ├── styles/
│   │   └── globals.css           # 100% preserved CSS
│   └── utils/
│       ├── mockData.js           # Mock data (from data.js)
│       └── helpers.js            # Utilities (from ui.js + app.js)
```

## Key Concepts

### 1. **State Management (AppContext)**

Replaces the vanilla JS global `S` object:

```javascript
// Old vanilla JS
const S = {
  user: null,
  token: null,
  regStep: 1,
  // ...
}

// New React with Context
const { user, setUser, token, setToken, toast } = useApp()
```

**Usage in components:**

```jsx
import { useApp } from '../context/AppContext'

export default function MyComponent() {
  const { user, toast } = useApp()

  const handleAction = () => {
    toast('Success!', 'ok')  // shows notification
  }

  return <div>{user?.name}</div>
}
```

### 2. **API Integration (services/api.js)**

Preserved from vanilla JS `apiFetch`, now using Axios:

```javascript
// Maintained API patterns
import { patientAPI, appointmentAPI, invoiceAPI } from '../services/api'

// Create
const newPatient = await patientAPI.create(data)

// List
const patients = await patientAPI.list(searchQuery)

// Update
await patientAPI.update(id, data)

// Delete
await patientAPI.delete(id)
```

**Token handling:** Automatically injected in all requests via interceptor.

### 3. **Mock Data (utils/mockData.js)**

All mock data from `data.js` preserved:

```javascript
import {
  PATS,
  APPTS,
  USERS,
  FIN_INVOICES,
  FIN_PAYMENTS,
  ROLE_CFG,
  NAV_BY_ROLE,
} from '../utils/mockData'
```

### 4. **Utilities (utils/helpers.js)**

All helper functions from `ui.js` and `app.js`:

```javascript
import {
  gradCol,           // color generation
  fmtKsh,            // currency formatting
  stBadge,           // status badge HTML
  apptBadge,         // appointment badge
  getInitials,       // name to initials
  validateEmail,     // email validation
  validatePhone,     // phone validation
  formatDate,        // date formatter
  formatTime,        // time formatter
  storage,           // localStorage wrapper
} from '../utils/helpers'
```

### 5. **CSS - 100% Preserved**

All CSS from `styles.css` copied to `src/styles/globals.css`. No changes needed:

- All classes work as-is
- Design tokens (CSS variables) preserved
- Animations, transitions, responsive design intact
- BEM naming convention maintained

## Getting Started

### Installation

```bash
cd frontend-react
npm install
```

### Development

```bash
npm run dev
```

Server will start at `http://localhost:5173`

### Build

```bash
npm run build
```

## Migration Checklist

- [x] Setup Vite + React skeleton
- [x] Extract CSS (no changes)
- [x] Create Context API state management
- [x] Setup API service with axios
- [x] Extract mock data (data.js logic)
- [x] Extract utilities (helpers from ui.js)
- [x] Create basic components (Auth, Sidebar, Topbar, Toast)
- [x] Create entry pages (AuthPage, AppPage, Dashboard)
- [ ] Convert remaining HTML sections to components
- [ ] Implement patient list/detail pages
- [ ] Implement appointments interface
- [ ] Implement finance/invoices
- [ ] Implement user management
- [ ] Implement prescriptions
- [ ] Add error boundaries
- [ ] Add loading states
- [ ] Add responsive design refinements

## Conversion Pattern

### Converting HTML to React Component

**Pattern: Keep structure, convert DOM to JSX**

**Old vanilla HTML/JS:**

```html
<div id="patients-section">
  <h2>Patients</h2>
  <div id="patientTable"></div>
</div>

<script>
  function renderPatients(list) {
    const tbody = document.getElementById('patientTable')
    tbody.innerHTML = list.map(p => `<tr>...</tr>`).join('')
  }
</script>
```

**New React:**

```jsx
import React, { useState, useEffect } from 'react'
import { patientAPI } from '../services/api'

export default function PatientSection() {
  const [patients, setPatients] = useState([])

  useEffect(() => {
    fetchPatients()
  }, [])

  const fetchPatients = async () => {
    try {
      const data = await patientAPI.list()
      setPatients(data)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div>
      <h2>Patients</h2>
      <div className="tbl-wrap">
        <table>
          <tbody>
            {patients.map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.status}</td>
                {/* More cells */}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

### Key Conversions

| Old (Vanilla JS) | New (React) |
| --- | --- |
| `document.getElementById()` | useState + ref |
| `element.innerHTML = ...` | JSX & state |
| `element.addEventListener()` | `onClick`, `onChange` |
| `element.classList.add()` | className with state |
| `element.style.display = ''` | conditional rendering |
| Global `S` object | `useApp()` context |
| `apiFetch()` calls | `patientAPI.create()` etc |
| Loop to render HTML | `.map()` to JSX |

## Component Examples

### Form Component

```jsx
import { useApp } from '../context/AppContext'

export default function PatientForm() {
  const [formData, setFormData] = useState({ name: '', email: '' })
  const { toast } = useApp()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await patientAPI.create(formData)
      toast('Patient created!', 'ok')
      setFormData({ name: '', email: '' })
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="fld">
        <label>Name</label>
        <input
          name="name"
          className="inp"
          value={formData.name}
          onChange={handleChange}
        />
      </div>
      <button type="submit" className="btn btn-primary">
        Create
      </button>
    </form>
  )
}
```

### List with Filtering

```jsx
import { useState, useEffect } from 'react'
import { patientAPI } from '../services/api'

export default function PatientList() {
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadPatients()
  }, [search])

  const loadPatients = async () => {
    try {
      const data = await patientAPI.list(search)
      setPatients(data)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <>
      <input
        placeholder="Search patients..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="inp"
      />
      <div className="tbl-wrap">
        <table>
          <tbody>
            {patients.map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
```

## API Calls with Error Handling

```jsx
const handleAction = async () => {
  try {
    const result = await patientAPI.create(formData)
    toast(`Patient ${result.id} created`, 'ok')
  } catch (error) {
    // Error already includes network + API error messages
    toast(error.message, 'err')
  }
}
```

## Local Storage Integration

```javascript
import { storage } from '../utils/helpers'

// Save
storage.set('user', userData)

// Retrieve
const user = storage.get('user')

// Remove
storage.remove('user')

// Clear all
storage.clear()
```

## Common Patterns

### Toggle Modal/Drawer

```jsx
const [isOpen, setIsOpen] = useState(false)

return (
  <>
    <button onClick={() => setIsOpen(true)}>Open</button>
    {isOpen && (
      <div className="modal">
        <button onClick={() => setIsOpen(false)}>Close</button>
        <div className="modal-bd">{/* content */}</div>
      </div>
    )}
  </>
)
```

### Active Tab

```jsx
const [activeTab, setActiveTab] = useState('overview')

return (
  <>
    <div className="tabs">
      <div
        className={`tab ${activeTab === 'overview' ? 'on' : ''}`}
        onClick={() => setActiveTab('overview')}
      >
        Overview
      </div>
      <div
        className={`tab ${activeTab === 'details' ? 'on' : ''}`}
        onClick={() => setActiveTab('details')}
      >
        Details
      </div>
    </div>
    {activeTab === 'overview' && <Overview />}
    {activeTab === 'details' && <Details />}
  </>
)
```

### Conditional Classes

```jsx
<div
  className={`
    card
    ${isActive ? 'active' : ''}
    ${isDarkMode ? 'dark' : 'light'}
  `}
>
  {content}
</div>
```

## Next Steps

1. **Start with one section** - Pick a feature (e.g., Patients page)
2. **Follow the pattern** - Create component, use hooks, call API
3. **Preserve all CSS class names** - Use existing classes as-is
4. **Test locally** - Run `npm run dev`
5. **Use mock data initially** - Switch to real API when ready
6. **Add error boundaries** - Wrap pages with ErrorBoundary

## Troubleshooting

### Styles not applied
- Ensure `globals.css` is imported in `main.jsx` ✓
- Check CSS class names match exactly

### API calls failing
- Verify Django backend running on `http://localhost:8000`
- Check `vite.config.js` proxy settings
- Use browser DevTools Network tab

### Context hook errors
- Always use `useApp()` inside components
- Never call outside of React components
- Wrap app with `<AppProvider>`

## Resources

- **React Docs**: https://react.dev
- **Vite Docs**: https://vitejs.dev
- **Context API**: https://react.dev/reference/react/useContext
- **Axios**: https://axios-http.com

## Support

For questions about specific conversions, refer to the component examples above or check existing components in `src/components/` and `src/pages/`.
