import { Platform } from 'react-native';

import {
  AuthResponse,
  DetailResponse,
  PickedImageAsset,
  PublicUser,
  UpdateProfilePayload,
  UserMe,
} from '../types/api';
import { apiClient } from './api';
import { getRefreshToken } from './tokenStorage';

export interface RegisterPayload {
  email: string;
  display_name: string;
  password: string;
  password_confirm: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface PasswordResetConfirmPayload {
  uid: string;
  token: string;
  new_password: string;
  new_password_confirm: string;
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/register/', payload);
  return data;
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login/', payload);
  return data;
}

export async function logoutUser(): Promise<void> {
  const refresh = await getRefreshToken();
  if (!refresh) {
    return;
  }
  await apiClient.post<DetailResponse>('/auth/logout/', { refresh });
}

export async function requestPasswordReset(email: string): Promise<DetailResponse> {
  const { data } = await apiClient.post<DetailResponse>('/auth/password-reset/', {
    email,
  });
  return data;
}

export async function confirmPasswordReset(
  payload: PasswordResetConfirmPayload,
): Promise<DetailResponse> {
  const { data } = await apiClient.post<DetailResponse>(
    '/auth/password-reset-confirm/',
    payload,
  );
  return data;
}

export async function fetchMe(): Promise<UserMe> {
  const { data } = await apiClient.get<UserMe>('/users/me/');
  return data;
}

export async function updateMe(payload: UpdateProfilePayload): Promise<UserMe> {
  const { data } = await apiClient.patch<UserMe>('/users/me/', payload);
  return data;
}

export async function deleteMe(password: string): Promise<DetailResponse> {
  const { data } = await apiClient.delete<DetailResponse>('/users/me/', {
    data: { password },
  });
  return data;
}

export async function fetchPublicUser(userId: string): Promise<PublicUser> {
  const { data } = await apiClient.get<PublicUser>(`/users/${userId}/`);
  return data;
}

export async function uploadAvatar(asset: PickedImageAsset): Promise<UserMe> {
  const formData = new FormData();
  if (Platform.OS === 'web') {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    formData.append('avatar', blob, asset.fileName);
  } else {
    formData.append('avatar', {
      uri: asset.uri,
      name: asset.fileName,
      type: asset.mimeType,
    } as unknown as Blob);
  }

  const { data } = await apiClient.post<UserMe>('/users/me/avatar/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function deleteAvatar(): Promise<UserMe> {
  const { data } = await apiClient.delete<UserMe>('/users/me/avatar/');
  return data;
}
