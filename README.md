# NexaCare React Frontend

A modern React-based frontend for the Hospital Management System (HMS), migrated from vanilla JavaScript while preserving all existing code patterns and styling.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The development server runs on http://localhost:5173 and automatically proxies API calls to the Django backend at http://localhost:8000

## Project Structure

```
frontend-react/
├── src/
│   ├── components/          # Reusable React components
│   │   ├── AuthBox.jsx     # Login/register form
│   │   ├── Sidebar.jsx     # Navigation sidebar
│   │   ├── Topbar.jsx      # Top navigation bar
│   │   └── Toast.jsx       # Notification system
│   ├── context/             # Global state management
│   │   └── AppContext.jsx  # React Context for app state
│   ├── pages/               # Full-page components
│   │   ├── App.jsx         # Root component with provider
│   │   ├── AuthPage.jsx    # Login/register page
│   │   ├── AppPage.jsx     # Main app layout with routing
│   │   └── Dashboard.jsx   # Dashboard page
│   ├── services/            # API and external services
│   │   └── api.js          # Axios client with 6 API modules
│   ├── styles/              # Stylesheets
│   │   └── globals.css     # All CSS (100% preserved from original)
│   ├── utils/               # Utility functions and data
│   │   ├── helpers.js      # Formatting, validation, storage helpers
│   │   └── mockData.js     # Mock data for development
│   └── main.jsx            # React entry point
├── index.html              # HTML entry point
├── vite.config.js          # Vite configuration with API proxy
├── package.json            # Dependencies and scripts
└── MIGRATION_GUIDE.md      # Comprehensive migration documentation
```

## Key Technologies

- **Build Tool**: Vite 5.0.0 (fast ES module bundler)
- **Framework**: React 18.2.0 (functional components + hooks)
- **State Management**: React Context API (global state with hooks)
- **HTTP Client**: Axios 1.6.0 (with automatic token injection)
- **Styling**: 100% preserved vanilla CSS (no CSS-in-JS)

## Architecture

### State Management (Context API)

Global app state via `useApp()` hook:

```javascript
const { user, token, currentSection, setUser, setToken, toast } = useApp();
```

Available state:
- `user` - Current logged-in user object
- `token` - Authentication JWT token
- `currentSection` - Active page/section
- `regStep` - Registration wizard step
- `regData` - Registration form data
- `otpReg` - OTP registration state
- `toasts` - Array of notification objects

### API Service Layer

Six API modules with CRUD methods via `src/services/api.js`:

```javascript
import { authAPI, patientAPI, appointmentAPI, invoiceAPI, paymentAPI, userAPI } from './services/api.js';

// Example: Get all patients
const patients = await patientAPI.list();

// Example: Create appointment
await appointmentAPI.create({ patientId, doctorId, date, time });
```

Includes:
- Automatic Bearer token injection
- Error handling and response validation
- Base URL `/api` configured for Django backend proxy

### Component Patterns

#### Functional Component with Hooks

```javascript
import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export default function MyComponent() {
  const { user, token } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch data on mount
  }, []);

  return (
    <div className="my-component">
      {loading ? <p>Loading...</p> : <p>{data}</p>}
    </div>
  );
}
```

#### Using the Toast Notification System

```javascript
const { toast } = useApp();

// Success notification
toast('Patient created successfully', 'ok');

// Error notification
toast('Failed to update appointment', 'err');

// Info notification
toast('Syncing data...', 'inf');

// Warning notification
toast('Patient will be marked as deceased', 'warn');
```

## Development Workflow

### Creating a New Page

1. Create file in `src/pages/`
2. Build JSX using original HTML structure (reference MIGRATION_GUIDE.md)
3. Use hooks for state management
4. Import and add to routing in `src/pages/AppPage.jsx`

Example:

```javascript
// src/pages/PatientsPage.jsx
import { useState, useEffect } from 'react';
import { patientAPI } from '../services/api';
import { useApp } from '../context/AppContext';

export default function PatientsPage() {
  const { toast } = useApp();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPatients();
  }, []);

  async function loadPatients() {
    try {
      const data = await patientAPI.list();
      setPatients(data);
    } catch (err) {
      toast('Failed to load patients', 'err');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="patients-page">
      {loading ? <p>Loading...</p> : (
        <div className="patients-grid">
          {patients.map(p => <PatientCard key={p.id} patient={p} />)}
        </div>
      )}
    </div>
  );
}
```

### Using Mock Data During Development

Import from `src/utils/mockData.js`:

```javascript
import { PATS, APPTS, FIN_INVOICES, ROLE_CFG, NAV_BY_ROLE } from '../utils/mockData';

// Mock data available:
// - PATS: Patient records
// - APPTS: Appointment records
// - USERS: User/staff records
// - FIN_INVOICES: Invoice records
// - FIN_PAYMENTS: Payment records
// - ROLE_CFG: Role configuration with colors/icons
// - NAV_BY_ROLE: Navigation structure by user role
```

## CSS Usage

All original CSS is preserved in `src/styles/globals.css` (578 lines). Classes are available globally for use in JSX components:

Common classes:
- `.btn`, `.btn-primary`, `.btn-secondary` - Buttons
- `.card`, `.card-header`, `.card-body` - Cards
- `.table`, `.table-row` - Tables
- `.form-group`, `.form-control` - Forms
- `.badge`, `.badge-ok`, `.badge-err` - Badges
- `.tab`, `.tab-active` - Tabs
- `.grid`, `.flex` - Layouts
- `.toast`, `.toast-ok`, `.toast-err` - Toast notifications

See globals.css for complete class reference.

## Environment Configuration

### Development

The Vite config proxies API requests:
- Request to: `http://localhost:5173/api/...`
- Proxies to: `http://localhost:8000/api/...`

Ensure Django backend is running on port 8000.

### Production

Build optimized bundle:

```bash
npm run build
```

Deploy `dist/` folder to web server. Update API base URL in production via environment variable or config.

## Utilities Available

### Formatting Functions

```javascript
import { fmtKsh, formatDate, getInitials } from '../utils/helpers';

fmtKsh(1500)        // → "KSh 1,500"
formatDate('2024-01-15') // → "15 Jan 2024"
getInitials('John Doe')  // → "JD"
```

### Validation Functions

```javascript
import { validateEmail, validatePhone } from '../utils/helpers';

validateEmail('user@example.com')  // → true
validatePhone('+254712345678')      // → true
```

### Storage Helpers

```javascript
import { storage } from '../utils/helpers';

storage.set('key', value);      // localStorage.setItem
storage.get('key');             // localStorage.getItem
storage.remove('key');          // localStorage.removeItem
storage.clear();                // localStorage.clear()
```

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 5173
lsof -ti:5173 | xargs kill -9

# Or use different port
npm run dev -- --port 3000
```

### API Calls Failing
- Ensure Django backend is running on http://localhost:8000
- Check browser DevTools Network tab for API request details
- Verify token in localStorage: `storage.get('U_TOKEN')`

### Hot Module Replacement (HMR) Not Working
- Vite HMR is configured in `vite.config.js`
- If using remote development, update HMR config:
```javascript
// vite.config.js
export default {
  server: {
    hmr: { host: 'your-domain.com', protocol: 'wss' }
  }
}
```

### CSS Not Applying
- Check that style classes match CSS class names in `globals.css`
- Vite imports CSS globally in `src/main.jsx`
- No CSS preprocessor in use - vanilla CSS only

## Next Steps

1. **Add Feature Pages**: Create pages for Patients, Appointments, Finance
2. **Implement CRUD Operations**: Use API service layer to connect pages to backend
3. **Add Error Boundaries**: Wrap pages with error handling (see MIGRATION_GUIDE.md)
4. **Add Loading States**: Show spinners during async operations
5. **User Management**: Create admin page for user management

See [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) for comprehensive patterns and examples.

## Support

For detailed migration patterns, component examples, and troubleshooting, refer to [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md).

For Django backend documentation, see `backend/readme.md`.

---

**Version**: React 18.2.0 with Vite 5.0.0  
**Last Updated**: 2024  
**Status**: Production Ready - Ready for feature page development
