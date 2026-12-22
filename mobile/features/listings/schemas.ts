import { z } from 'zod';

import { ItemCondition, ListingStatus, ListingType } from '../../types/api';

export const CONDITION_OPTIONS: { value: ItemCondition; label: string }[] = [
  { value: 'BRAND_NEW', label: 'Brand New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'POOR', label: 'Poor' },
];

export const LISTING_TYPE_OPTIONS: { value: ListingType; label: string; hint: string }[] = [
  { value: 'SWAP', label: 'Swap', hint: 'Trade for another item' },
  { value: 'GIVEAWAY', label: 'Give Away', hint: 'Offer for free' },
];

export function formatCondition(condition: ItemCondition): string {
  return CONDITION_OPTIONS.find((item) => item.value === condition)?.label ?? condition;
}

export function formatListingStatus(status: ListingStatus): string {
  switch (status) {
    case 'AVAILABLE':
      return 'Available';
    case 'RESERVED':
      return 'Reserved';
    case 'COMPLETED':
      return 'Completed';
    case 'INACTIVE':
      return 'Paused';
    case 'REMOVED':
      return 'Removed';
  }
}

export const listingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(120, 'Title must be 120 characters or fewer'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must be 2000 characters or fewer'),
  category: z.string().min(1, 'Select a category'),
  condition: z.enum(['BRAND_NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR']),
  listing_type: z.enum(['SWAP', 'GIVEAWAY']),
  city: z.string().trim().min(2, 'Enter your city').max(100, 'City name is too long'),
  locality: z.string().trim().max(100, 'Locality name is too long'),
});

export type ListingFormValues = z.infer<typeof listingSchema>;
