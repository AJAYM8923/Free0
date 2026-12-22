export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  database: 'connected' | 'disconnected';
  timestamp: string;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface UserMe {
  id: string;
  email: string;
  email_verified: boolean;
  date_joined: string;
  display_name: string;
  avatar_url: string;
  avatar_storage_id: string;
  bio: string;
  city: string;
  locality: string;
  latitude: string | null;
  longitude: string | null;
  average_rating: number | null;
  completed_exchanges_count: number;
}

export interface PublicUser {
  id: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  city: string;
  locality: string;
  date_joined: string;
  average_rating: number | null;
  completed_exchanges_count: number;
}

export interface AuthResponse {
  user: UserMe;
  tokens: TokenPair;
}

export interface DetailResponse {
  detail: string;
}

export interface UpdateProfilePayload {
  display_name?: string;
  bio?: string;
  city?: string;
  locality?: string;
  latitude?: string | null;
  longitude?: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  sort_order: number;
}

export type ItemCondition = 'BRAND_NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'POOR';
export type ListingType = 'SWAP' | 'GIVEAWAY';
export type ListingStatus =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'COMPLETED'
  | 'INACTIVE'
  | 'REMOVED';

export interface ListingImage {
  id: string;
  image_url: string;
  display_order: number;
}

export interface ListingOwner {
  id: string;
  display_name: string;
  avatar_url: string;
  city: string;
  locality: string;
}

export interface Listing {
  id: string;
  owner: ListingOwner;
  category: Category;
  title: string;
  description: string;
  condition: ItemCondition;
  listing_type: ListingType;
  status: ListingStatus;
  city: string;
  locality: string;
  images: ListingImage[];
  distance_km?: number | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PickedImageAsset {
  uri: string;
  fileName: string;
  mimeType: string;
}

export type ExchangeStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'AWAITING_CONFIRMATION'
  | 'COMPLETED'
  | 'DISPUTED';

export interface ExchangeRequest {
  id: string;
  sender: ListingOwner;
  receiver: ListingOwner;
  requested_item: Listing;
  offered_item: Listing | null;
  request_type: ListingType;
  status: ExchangeStatus;
  message: string;
  dispute_reason: string;
  conversation_id: string | null;
  sender_confirmed_at: string | null;
  receiver_confirmed_at: string | null;
  accepted_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateExchangePayload {
  requested_item: string;
  offered_item?: string | null;
  message?: string;
}

export interface Conversation {
  id: string;
  exchange_id: string;
  exchange_status: ExchangeStatus;
  item_title: string;
  item_thumbnail_url: string | null;
  other_user: ListingOwner;
  last_message_content: string | null;
  last_message_at: string | null;
  unread_count: number;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  conversation: string;
  sender: ListingOwner;
  content: string;
  read_at: string | null;
  created_at: string;
}

export type NotificationType =
  | 'EXCHANGE_REQUESTED'
  | 'EXCHANGE_ACCEPTED'
  | 'EXCHANGE_REJECTED'
  | 'EXCHANGE_CANCELLED'
  | 'EXCHANGE_COMPLETED'
  | 'EXCHANGE_DISPUTED'
  | 'NEW_MESSAGE'
  | 'REVIEW_REMINDER';

export interface NotificationItem {
  id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  related_resource_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface WishListItem {
  id: string;
  user: ListingOwner;
  category: Category;
  title: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReviewItem {
  id: string;
  exchange_request: string;
  reviewer: ListingOwner;
  reviewed_user_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export type ReportReason =
  | 'PROHIBITED_ITEM'
  | 'SCAM_OR_FRAUD'
  | 'HARASSMENT'
  | 'SPAM'
  | 'MISLEADING_LISTING'
  | 'OTHER';

export interface BlockedUserItem {
  id: string;
  blocked_user: ListingOwner;
  created_at: string;
}
