import { Platform } from 'react-native';

import {
  Category,
  ItemCondition,
  Listing,
  ListingImage,
  ListingStatus,
  ListingType,
  PaginatedResponse,
  PickedImageAsset,
} from '../types/api';
import { apiClient } from './api';

export interface CreateListingPayload {
  category: string;
  title: string;
  description: string;
  condition: ItemCondition;
  listing_type: ListingType;
  city: string;
  locality?: string;
  latitude?: string;
  longitude?: string;
  images: PickedImageAsset[];
}

export interface ListingQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  category?: string;
  listing_type?: ListingType;
  condition?: ItemCondition;
  city?: string;
  ordering?: '-created_at' | 'created_at' | 'title';
}

export interface NearbyQueryParams extends Omit<ListingQueryParams, 'ordering'> {
  lat: number;
  lon: number;
  radius_km?: number;
}

export interface UpdateListingPayload {
  category?: string;
  title?: string;
  description?: string;
  condition?: ItemCondition;
  listing_type?: ListingType;
  status?: 'AVAILABLE' | 'INACTIVE';
  city?: string;
  locality?: string;
}

async function appendImagesToFormData(
  formData: FormData,
  images: PickedImageAsset[],
): Promise<void> {
  for (const image of images) {
    if (Platform.OS === 'web') {
      const response = await fetch(image.uri);
      const blob = await response.blob();
      formData.append('images', blob, image.fileName);
    } else {
      formData.append('images', {
        uri: image.uri,
        name: image.fileName,
        type: image.mimeType,
      } as unknown as Blob);
    }
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<Category[]>('/categories/');
  return data;
}

export async function fetchListings(
  paramsOrPage: number | ListingQueryParams = 1,
): Promise<PaginatedResponse<Listing>> {
  const params: ListingQueryParams =
    typeof paramsOrPage === 'number' ? { page: paramsOrPage } : paramsOrPage;
  const { data } = await apiClient.get<PaginatedResponse<Listing>>('/listings/', {
    params,
  });
  return data;
}

export async function fetchNearbyListings(
  params: NearbyQueryParams,
): Promise<PaginatedResponse<Listing>> {
  const { data } = await apiClient.get<PaginatedResponse<Listing>>('/listings/nearby/', {
    params,
  });
  return data;
}

export async function fetchMyListings(
  status?: ListingStatus,
): Promise<PaginatedResponse<Listing>> {
  const { data } = await apiClient.get<PaginatedResponse<Listing>>('/listings/my/', {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function fetchListingDetail(listingId: string): Promise<Listing> {
  const { data } = await apiClient.get<Listing>(`/listings/${listingId}/`);
  return data;
}

export async function createListing(payload: CreateListingPayload): Promise<Listing> {
  const formData = new FormData();
  formData.append('category', payload.category);
  formData.append('title', payload.title);
  formData.append('description', payload.description);
  formData.append('condition', payload.condition);
  formData.append('listing_type', payload.listing_type);
  formData.append('city', payload.city);
  formData.append('locality', payload.locality ?? '');
  if (payload.latitude && payload.longitude) {
    formData.append('latitude', payload.latitude);
    formData.append('longitude', payload.longitude);
  }
  await appendImagesToFormData(formData, payload.images);

  const { data } = await apiClient.post<Listing>('/listings/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function updateListing(
  listingId: string,
  payload: UpdateListingPayload,
): Promise<Listing> {
  const { data } = await apiClient.patch<Listing>(`/listings/${listingId}/`, payload);
  return data;
}

export async function deleteListing(listingId: string): Promise<void> {
  await apiClient.delete(`/listings/${listingId}/`);
}

export async function uploadListingImages(
  listingId: string,
  images: PickedImageAsset[],
): Promise<ListingImage[]> {
  const formData = new FormData();
  await appendImagesToFormData(formData, images);
  const { data } = await apiClient.post<ListingImage[]>(
    `/listings/${listingId}/images/`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

export async function deleteListingImage(
  listingId: string,
  imageId: string,
): Promise<void> {
  await apiClient.delete(`/listings/${listingId}/images/${imageId}/`);
}
