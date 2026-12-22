import { PaginatedResponse, ReviewItem, WishListItem } from '../types/api';
import { apiClient } from './api';

export async function fetchWishLists(params?: {
  mine?: boolean;
  search?: string;
  category?: string;
}): Promise<PaginatedResponse<WishListItem>> {
  const { data } = await apiClient.get<PaginatedResponse<WishListItem>>('/wishlists/', {
    params: params
      ? {
          mine: params.mine ? 'true' : undefined,
          search: params.search || undefined,
          category: params.category || undefined,
        }
      : undefined,
  });
  return data;
}

export async function createWishList(payload: {
  category: string;
  title: string;
  description: string;
}): Promise<WishListItem> {
  const { data } = await apiClient.post<WishListItem>('/wishlists/', payload);
  return data;
}

export async function deleteWishList(wishlistId: string): Promise<void> {
  await apiClient.delete(`/wishlists/${wishlistId}/`);
}

export async function submitReview(payload: {
  exchange_request: string;
  rating: number;
  comment: string;
}): Promise<ReviewItem> {
  const { data } = await apiClient.post<ReviewItem>('/reviews/', payload);
  return data;
}

export async function fetchUserReviews(
  userId: string,
): Promise<PaginatedResponse<ReviewItem>> {
  const { data } = await apiClient.get<PaginatedResponse<ReviewItem>>(
    `/users/${userId}/reviews/`,
  );
  return data;
}
