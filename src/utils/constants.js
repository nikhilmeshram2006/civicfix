// CivicFix Core Constants & Route Definitions

export const ROUTES = {
  HOME: '/',
  EXPLORE: '/explore',
  ISSUE_DETAILS: '/issues/:id',
  REPORT: '/report',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  ABOUT: '/about',
  CONTACT: '/contact',
  DASHBOARD: '/dashboard',
  AUTHORITY: import.meta.env.VITE_GOV_PATH || '/authority',
  CONSOLE: import.meta.env.VITE_CONSOLE_PATH || '/internal-console',
};

export const ROLES = {
  CITIZEN: 'citizen',
  AUTHORITY: 'authority',
  ADMIN: 'admin',
};

export const ROLE_DASHBOARD_PATH = {
  citizen: ROUTES.DASHBOARD,
  authority: ROUTES.AUTHORITY,
  admin: ROUTES.CONSOLE,
};

export const ISSUE_STATUSES = {
  submitted: {
    value: 'submitted',
    label: 'Submitted',
    description: 'Citizen submitted a report with required details.',
    bg: 'bg-[#E8EDF4]',
    text: 'text-[#172033]',
    dot: '#64748B',
    pinColor: '#64748B',
  },
  under_review: {
    value: 'under_review',
    label: 'Under Review',
    description: 'Report is checked for validity and potential duplicates.',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    dot: '#D97706',
    pinColor: '#D97706',
  },
  assigned: {
    value: 'assigned',
    label: 'Assigned',
    description: 'Assigned to a verified local authority for action.',
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    dot: '#2563EB',
    pinColor: '#2563EB',
  },
  in_progress: {
    value: 'in_progress',
    label: 'In Progress',
    description: 'Authority is actively working on resolving the problem.',
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    dot: '#4F46E5',
    pinColor: '#4F46E5',
  },
  resolved: {
    value: 'resolved',
    label: 'Resolved',
    description: 'Authority provided a resolution update and evidence.',
    bg: 'bg-[#DCECE3]',
    text: 'text-[#126E4B]',
    dot: '#16865C',
    pinColor: '#16865C',
  },
  closed: {
    value: 'closed',
    label: 'Closed',
    description: 'Report closed after review and verification.',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    dot: '#334155',
    pinColor: '#334155',
  },
  rejected: {
    value: 'rejected',
    label: 'Rejected',
    description: 'Invalid, incomplete, or unsupported report.',
    bg: 'bg-red-50',
    text: 'text-red-700',
    dot: '#DC2626',
    pinColor: '#DC2626',
  },
  duplicate: {
    value: 'duplicate',
    label: 'Duplicate',
    description: 'Already reported issue linked to an existing case.',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    dot: '#7C3AED',
    pinColor: '#7C3AED',
  },
  reopened: {
    value: 'reopened',
    label: 'Reopened',
    description: 'Issue remains unresolved after prior closure.',
    bg: 'bg-orange-50',
    text: 'text-orange-800',
    dot: '#EA580C',
    pinColor: '#EA580C',
  },
};

export const ISSUE_STATUS_LIST = Object.values(ISSUE_STATUSES);

export const PRIORITIES = {
  low: { value: 'low', label: 'Low', bg: 'bg-slate-100', text: 'text-slate-700' },
  medium: { value: 'medium', label: 'Medium', bg: 'bg-blue-50', text: 'text-blue-700' },
  high: { value: 'high', label: 'High', bg: 'bg-amber-50', text: 'text-amber-800' },
  critical: { value: 'critical', label: 'Critical', bg: 'bg-red-50', text: 'text-red-700' },
};

export const PRIORITY_LIST = Object.values(PRIORITIES);

export const INDIA_MAP_CENTER = [20.5937, 78.9629];
export const INDIA_DEFAULT_ZOOM = 5;
export const INDIA_BOUNDS = {
  minLat: 6.5,
  maxLat: 37.5,
  minLng: 68.0,
  maxLng: 97.5,
};

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const MAX_DOC_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export const GRIEVANCE_CONTACT = {
  officerName: 'CivicFix Grievance Redressal Desk',
  email: 'grievance@civicfix.in',
  supportEmail: 'support@civicfix.in',
  responseWindow: 'Within 48 business hours (DPDP Act compliant)',
};
