import axios from 'axios';

import { HealthCheckResponse } from '../types/api';
import { apiClient } from './api';

export interface HealthCheckResult {
  reachable: boolean;
  healthy: boolean;
  data?: HealthCheckResponse;
  errorMessage?: string;
}

export async function fetchHealthStatus(
  signal?: AbortSignal,
): Promise<HealthCheckResult> {
  try {
    const response = await apiClient.get<HealthCheckResponse>('/health/', {
      signal,
    });
    return {
      reachable: true,
      healthy: response.data.status === 'ok',
      data: response.data,
    };
  } catch (error) {
    if (axios.isCancel(error)) {
      throw error;
    }

    // Backend responded with 503 degraded health payload.
    if (axios.isAxiosError<HealthCheckResponse>(error) && error.response?.data) {
      const payload = error.response.data;
      if (payload && typeof payload === 'object' && 'database' in payload) {
        return {
          reachable: true,
          healthy: false,
          data: payload,
          errorMessage: `Database ${payload.database}`,
        };
      }
      return {
        reachable: true,
        healthy: false,
        errorMessage: `HTTP ${error.response.status}`,
      };
    }

    return {
      reachable: false,
      healthy: false,
      errorMessage: 'Unable to reach backend server',
    };
  }
}
