import { apiRequest } from './client';

export function unsubscribeFromCampaigns(token) {
  return apiRequest('/api/marketing/unsubscribe', {
    method: 'POST',
    body: { token },
    auth: false,
  });
}
