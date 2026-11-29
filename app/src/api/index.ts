import type { Api } from './types';
import { createDemoApi } from './demo';
import { LIVE, PB_URL } from '@/config/env';

/**
 * Giriş sistemi açıksa (VITE_AUTH_ENABLED=true ve VITE_PB_URL dolu) PocketBase'e bağlanır,
 * değilse tarayıcı içi demo veriyle çalışır.
 */
export async function createApi(): Promise<Api> {
  if (LIVE) {
    const { createPocketBaseApi } = await import('./pocketbase');
    return createPocketBaseApi(PB_URL);
  }
  return createDemoApi();
}
