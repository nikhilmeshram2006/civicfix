import { z } from 'zod';
import {
  ALLOWED_DOC_TYPES,
  ALLOWED_IMAGE_TYPES,
  INDIA_BOUNDS,
  MAX_DOC_SIZE_BYTES,
  MAX_IMAGE_SIZE_BYTES,
} from './constants';

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email address or username'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address'),
    phone: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || /^[6-9]\d{9}$/.test(val.replace(/^\+91[\s-]?/, '')),
        'Enter a valid 10-digit Indian mobile number'
      ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const reportIssueSchema = z.object({
  title: z
    .string()
    .trim()
    .min(6, 'Title should be at least 6 characters')
    .max(120, 'Keep the title under 120 characters'),
  categoryId: z.string().min(1, 'Please select an issue category'),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  jurisdictionId: z.string().min(1, 'Please select a municipal or panchayat jurisdiction'),
  address: z
    .string()
    .trim()
    .min(5, 'Please enter a street address, landmark, or area')
    .max(250),
  description: z
    .string()
    .trim()
    .min(20, 'Please describe the problem clearly (at least 20 characters)')
    .max(2000),
  latitude: z.coerce
    .number()
    .min(INDIA_BOUNDS.minLat, `Latitude must be within India (${INDIA_BOUNDS.minLat} to ${INDIA_BOUNDS.maxLat})`)
    .max(INDIA_BOUNDS.maxLat, `Latitude must be within India (${INDIA_BOUNDS.minLat} to ${INDIA_BOUNDS.maxLat})`),
  longitude: z.coerce
    .number()
    .min(INDIA_BOUNDS.minLng, `Longitude must be within India (${INDIA_BOUNDS.minLng} to ${INDIA_BOUNDS.maxLng})`)
    .max(INDIA_BOUNDS.maxLng, `Longitude must be within India (${INDIA_BOUNDS.minLng} to ${INDIA_BOUNDS.maxLng})`),
});

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(2, 'Comment cannot be empty')
    .max(800, 'Comment must be under 800 characters'),
});

export const authorityApplicationSchema = z.object({
  organizationName: z.string().trim().min(3, 'Enter your department or organization name').max(150),
  designation: z.string().trim().min(2, 'Enter your official designation').max(100),
  officialEmail: z.string().trim().email('Enter a valid official email address'),
  jurisdictionId: z.string().min(1, 'Select the jurisdiction you represent'),
});

export const statusUpdateSchema = z.object({
  status: z.enum([
    'submitted',
    'under_review',
    'assigned',
    'in_progress',
    'resolved',
    'closed',
    'rejected',
    'duplicate',
    'reopened',
  ]),
  note: z.string().trim().min(4, 'Add a short progress note for citizens').max(600),
});

export const categorySchema = z.object({
  name: z.string().trim().min(3, 'Category name is required').max(80),
  description: z.string().trim().min(10, 'Provide a concise description').max(240),
  icon: z.string().trim().min(1, 'Icon name is required'),
});

export const jurisdictionSchema = z.object({
  name: z.string().trim().min(2, 'Jurisdiction name is required').max(120),
  type: z.enum(['state', 'district', 'municipal', 'panchayat']),
  stateCode: z
    .string()
    .trim()
    .min(2, 'Use 2-letter Indian state code (e.g. MH, KA)')
    .max(4)
    .toUpperCase(),
  districtCode: z.string().trim().max(20).optional(),
  parentId: z.string().optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  topic: z.enum(['general', 'bug', 'authority', 'privacy', 'abuse']),
  message: z.string().trim().min(15, 'Message must be at least 15 characters').max(1500),
});

export function validateImageFile(file) {
  if (!file) return 'No file selected';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `"${file.name}" is unsupported. Allowed formats: JPEG, PNG, or WebP.`;
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return `"${file.name}" exceeds the 5 MB image limit.`;
  }
  return null;
}

export function validateDocumentFile(file) {
  if (!file) return 'Verification document is required';
  if (!ALLOWED_DOC_TYPES.includes(file.type)) {
    return `"${file.name}" is unsupported. Allowed formats: PDF, JPEG, or PNG.`;
  }
  if (file.size > MAX_DOC_SIZE_BYTES) {
    return `"${file.name}" exceeds the 10 MB document limit.`;
  }
  return null;
}
