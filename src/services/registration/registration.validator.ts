// ============================================================================
// SPORTXTREME EVENTS — Registration Validator (Zod Schema)
// ============================================================================

import { z } from 'zod';

export const RawRegistrationRowSchema = z.object({
  registrationRef: z.string().min(3, 'Registration reference is required'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  displayName: z.string().optional(),
  clubNameOrCode: z.string().min(2, 'Club affiliation is required'),
  sportNameOrCode: z.string().min(2, 'Sport name is required'),
  eventCategory: z.string().min(2, 'Category is required'),
  gender: z.string().min(1, 'Gender is required'),
  dateOfBirth: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email('Invalid email').optional().or(z.literal('')),
  paymentStatus: z.string().optional(),
  timestamp: z.string().optional(),
  partnerName: z.string().optional(),
  teamName: z.string().optional(),
});

export const RegistrationBatchSchema = z.array(RawRegistrationRowSchema);
