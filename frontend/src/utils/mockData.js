/**
 * Mock Data - Preserved from original data.js
 * These can be replaced with API calls
 */

/* ── PATIENTS ────────────────────────────────── */
export const PATS = [
  { id:'P-001', name:'Alice Wanjiku',   age:45, sex:'F', cond:'Hypertension',       visit:'Jan 30', status:'Active',   blood:'A+',  ph:'+254712345678', dob:'1980-03-14', ins:'NHIF-123456', allergy:'Penicillin'  },
  { id:'P-002', name:'Peter Otieno',    age:62, sex:'M', cond:'Type 2 Diabetes',    visit:'Jan 28', status:'Active',   blood:'O+',  ph:'+254723456789', dob:'1963-07-22', ins:'AAR-789012',  allergy:'None'        },
  { id:'P-003', name:'Mary Njeri',      age:38, sex:'F', cond:'Chest Pain',         visit:'Jan 30', status:'Critical', blood:'B+',  ph:'+254734567890', dob:'1987-11-05', ins:'Jubilee',     allergy:'Sulfa drugs' },
  { id:'P-004', name:'James Kamau',     age:55, sex:'M', cond:'Post-op Follow-up',  visit:'Jan 27', status:'Stable',   blood:'AB-', ph:'+254745678901', dob:'1970-01-30', ins:'NHIF-654321', allergy:'None'        },
  { id:'P-005', name:'Grace Achieng',   age:29, sex:'F', cond:'Pregnancy (32 wks)', visit:'Jan 29', status:'Active',   blood:'O-',  ph:'+254756789012', dob:'1996-06-18', ins:'Britam',      allergy:'Latex'       },
  { id:'P-006', name:'Samuel Kipchoge', age:48, sex:'M', cond:'Chronic Back Pain',  visit:'Jan 25', status:'Stable',   blood:'A-',  ph:'+254767890123', dob:'1977-09-03', ins:'CIC',         allergy:'NSAIDs'      },
]

/* ── APPOINTMENTS ────────────────────────────────– */
export const APPTS = [
  { t:'08:30', p:'Alice Wanjiku',   d:'Dr. Kimani',  type:'Follow-up',       s:'Confirmed'   },
  { t:'09:00', p:'Peter Otieno',    d:'Dr. Otieno',  type:'Diabetic Review', s:'In Progress' },
  { t:'09:45', p:'Mary Njeri',      d:'Dr. Kimani',  type:'Emergency',       s:'Urgent'      },
  { t:'10:30', p:'James Kamau',     d:'Dr. Waweru',  type:'Post-op Review',  s:'Scheduled'   },
  { t:'11:00', p:'Grace Achieng',   d:'Dr. Waweru',  type:'Antenatal',       s:'Scheduled'   },
  { t:'14:00', p:'Samuel Kipchoge', d:'Dr. Otieno',  type:'Consultation',    s:'Scheduled'   },
]

/* ── USERS ───────────────────────────────────────– */
export const USERS = [
  { id:'U-001', name:'Sarah Kimani',      role:'Doctor',                  email:'sarah.kimani@hospital.ke',    status:'Active',   created:'2024-01-15', dept:'Cardiology'   },
  { id:'U-002', name:'Diana Mwangi',      role:'Health Records Officer',  email:'diana.mwangi@hospital.ke',    status:'Active',   created:'2024-01-20', dept:'Records'      },
  { id:'U-003', name:'Alice Wanjiku',     role:'Patient',                 email:'alice.wanjiku@email.com',     status:'Active',   created:'2024-02-01', dept:'—'            },
  { id:'U-004', name:'Brian Omondi',      role:'Lab Technician',          email:'brian.omondi@hospital.ke',    status:'Active',   created:'2024-01-25', dept:'Laboratory'   },
  { id:'U-005', name:'Carol Njeru',       role:'Pharmacist',              email:'carol.njeru@hospital.ke',     status:'Active',   created:'2024-01-30', dept:'Pharmacy'     },
  { id:'U-006', name:'Faith Muthoni',     role:'Finance Officer',         email:'faith.muthoni@hospital.ke',   status:'Active',   created:'2024-02-07', dept:'Finance'      },
  { id:'U-007', name:'Kevin Kiptoo',      role:'Cashier',                 email:'kevin.kiptoo@hospital.ke',    status:'Active',   created:'2024-02-10', dept:'Finance'      },
  { id:'U-008', name:'Moses Wekesa',      role:'Administrator',           email:'moses.wekesa@hospital.ke',    status:'Active',   created:'2024-01-10', dept:'Admin'        },
  { id:'U-009', name:'Dr. James Waweru',  role:'Doctor',                  email:'james.waweru@hospital.ke',    status:'Active',   created:'2024-02-05', dept:'Surgery'      },
]

/* ── FINANCE ─────────────────────────────────────– */
export const FIN_INVOICES = [
  { id:'INV-77F3A110', patient:'Daniel Kimani', service:'Cardiology Review', total:12500, balance:0,    status:'Paid',           due:'2026-03-15' },
  { id:'INV-19C03EAB', patient:'Grace Mutua',   service:'Lab Panel',         total:6500,  balance:3500, status:'Partially Paid', due:'2026-03-28' },
  { id:'INV-44AC9812', patient:'Naomi Achieng', service:'Maternity Review',  total:8500,  balance:8500, status:'Issued',         due:'2026-03-27' },
  { id:'INV-5BD821AF', patient:'Peter Otieno',  service:'Diabetes Clinic',   total:9500,  balance:9500, status:'Overdue',        due:'2026-03-20' },
]

export const FIN_PAYMENTS = [
  { id:'PAY-3001C8AD', patient:'Daniel Kimani', invoice:'INV-77F3A110', amount:12500, method:'Insurance',    status:'Completed', date:'2026-03-15 09:10' },
  { id:'PAY-117FA441', patient:'Grace Mutua',   invoice:'INV-19C03EAB', amount:3000,  method:'Mobile Money', status:'Completed', date:'2026-03-26 13:42' },
  { id:'PAY-8210AB22', patient:'Naomi Achieng', invoice:'INV-44AC9812', amount:8500,  method:'Cash',         status:'Pending',   date:'2026-03-27 08:21' },
]

/* ── ROLE CONFIGURATION ──────────────────────────– */
export const ROLE_CFG = {
  'Doctor': {
    pfx: 'Dr.',
    av: '👨‍⚕️',
    col: 'var(--cyan)',
  },
  'Health Records Officer': {
    pfx: '',
    av: '📋',
    col: 'var(--sky)',
  },
  'Patient': {
    pfx: '',
    av: '👤',
    col: 'var(--sky)',
  },
  'Lab Technician': {
    pfx: '',
    av: '🧪',
    col: 'var(--violet)',
  },
  'Pharmacist': {
    pfx: '',
    av: '💊',
    col: 'var(--green)',
  },
  'Nurse': {
    pfx: '',
    av: '👩‍⚕️',
    col: 'var(--amber)',
  },
  'Finance Officer': {
    pfx: '',
    av: '💰',
    col: 'var(--amber)',
  },
  'Cashier': {
    pfx: '',
    av: '💳',
    col: 'var(--amber)',
  },
  'Administrator': {
    pfx: '',
    av: '⚙️',
    col: 'var(--violet)',
  },
}

/* ── NAVBAR BY ROLE ───────────────────────────────– */
export const NAV_BY_ROLE = {
  Doctor: [
    { id:'s-dashboard',    i:'🏠', l:'Dashboard'              },
    { id:'s-patients',    i:'👥', l:'Patients'              },
    { id:'s-appts',       i:'📅', l:'Appointments'          },
    { id:'s-prescriptions', i:'💊', l:'Prescriptions'        },
    { id:'s-lab-requests', i:'🧪', l:'Lab Requests'          },
    { id:'s-referrals',   i:'→', l:'Referrals'              },
    { id:'s-settings',    i:'⚙️', l:'Settings'              },
  ],
  'Health Records Officer': [
    { id:'s-dashboard',    i:'🏠', l:'Dashboard'              },
    { id:'s-patients',    i:'👥', l:'All Patients'     },
    { id:'s-appts',       i:'🗓', l:'My Appointments' },
    { id:'s-settings',    i:'⚙️', l:'Settings'              },
  ],
  Patient: [
    { id:'s-dashboard',    i:'🏠', l:'Dashboard'              },
    { id:'s-profile',     i:'👤', l:'My Profile'           },
    { id:'s-appts',       i:'🗓', l:'My Appointments' },
    { id:'s-prescriptions', i:'💊', l:'Prescriptions'        },
    { id:'s-lab-results',  i:'🧪', l:'Lab Results'          },
    { id:'s-settings',    i:'⚙️', l:'Settings'              },
  ],
  Administrator: [
    { id:'s-dashboard',    i:'🏠', l:'Dashboard'              },
    { id:'s-patients',    i:'👥', l:'Patients'              },
    { id:'s-users',        i:'👥', l:'User Management'   },
    { id:'s-finance',      i:'💰', l:'Finance'              },
    { id:'s-appts',       i:'📅', l:'Appointments'       },
    { id:'s-settings',    i:'⚙️', l:'Settings'              },
  ],
}

export default {
  PATS,
  APPTS,
  USERS,
  FIN_INVOICES,
  FIN_PAYMENTS,
  ROLE_CFG,
  NAV_BY_ROLE,
}
