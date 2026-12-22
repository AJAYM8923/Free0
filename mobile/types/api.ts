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
