import { request } from './apiService';

export interface TelegramStatusData {
  has_token: boolean;
  token_preview: string | null;
  bot_username: string;
  bot_url: string;
  bot_info: {
    id: number;
    is_bot: boolean;
    first_name: string;
    username: string;
    can_join_groups?: boolean;
  } | null;
  bot_error: string | null;
  chat_id: string;
  channel_id: string;
  contact_username: string;
  is_enabled: boolean;
  updated_at: string | null;
}

export interface TelegramDiscoveredChat {
  chat_id: string;
  type: string;
  title: string;
  username: string | null;
  last_text: string;
  date: string | null;
}

export const telegramApi = {
  getStatus: () =>
    request<{ success: boolean; data: TelegramStatusData }>('/telegram/status'),

  updateConfig: (data: {
    chat_id?: string;
    channel_id?: string;
    contact_username?: string;
    is_enabled?: boolean;
  }) =>
    request<{ success: boolean; message: string; data: any }>('/telegram/config', {
      method: 'PUT',
      data,
    }),

  getUpdates: () =>
    request<{ success: boolean; data: TelegramDiscoveredChat[] }>('/telegram/updates'),

  sendMessage: (data: { message?: string; target_chat_id?: string }) =>
    request<{ success: boolean; message: string; data: any }>('/telegram/send-message', {
      method: 'POST',
      data,
    }),

  sendBooking: (bookingId: number) =>
    request<{ success: boolean; message: string; data: any }>(`/telegram/send-booking/${bookingId}`, {
      method: 'POST',
    }),
};
