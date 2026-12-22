import {
  CreateExchangePayload,
  ExchangeRequest,
  ExchangeStatus,
  PaginatedResponse,
} from '../types/api';
import { apiClient } from './api';

export async function createExchange(
  payload: CreateExchangePayload,
): Promise<ExchangeRequest> {
  const { data } = await apiClient.post<ExchangeRequest>('/exchanges/', payload);
  return data;
}

export async function fetchExchanges(
  scope: 'all' | 'sent' | 'received' = 'all',
  status?: ExchangeStatus,
): Promise<PaginatedResponse<ExchangeRequest>> {
  const path =
    scope === 'sent'
      ? '/exchanges/sent/'
      : scope === 'received'
        ? '/exchanges/received/'
        : '/exchanges/';
  const { data } = await apiClient.get<PaginatedResponse<ExchangeRequest>>(path, {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function fetchExchangeDetail(
  exchangeId: string,
): Promise<ExchangeRequest> {
  const { data } = await apiClient.get<ExchangeRequest>(`/exchanges/${exchangeId}/`);
  return data;
}

export async function acceptExchange(exchangeId: string): Promise<ExchangeRequest> {
  const { data } = await apiClient.post<ExchangeRequest>(
    `/exchanges/${exchangeId}/accept/`,
  );
  return data;
}

export async function rejectExchange(exchangeId: string): Promise<ExchangeRequest> {
  const { data } = await apiClient.post<ExchangeRequest>(
    `/exchanges/${exchangeId}/reject/`,
  );
  return data;
}

export async function cancelExchange(exchangeId: string): Promise<ExchangeRequest> {
  const { data } = await apiClient.post<ExchangeRequest>(
    `/exchanges/${exchangeId}/cancel/`,
  );
  return data;
}

export async function confirmExchangeComplete(
  exchangeId: string,
): Promise<ExchangeRequest> {
  const { data } = await apiClient.post<ExchangeRequest>(
    `/exchanges/${exchangeId}/complete/`,
  );
  return data;
}

export async function disputeExchange(
  exchangeId: string,
  reason: string,
): Promise<ExchangeRequest> {
  const { data } = await apiClient.post<ExchangeRequest>(
    `/exchanges/${exchangeId}/dispute/`,
    { reason },
  );
  return data;
}
