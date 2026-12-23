import { request, BACKEND_URL } from './apiService';

export interface HeroBannerSlide {
  id?: number;
  title: string;
  image_url: string;
  is_active?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_HERO_SLIDES: HeroBannerSlide[] = [
  {
    id: 1,
    title: 'Modern Salon & Styling Studio',
    image_url:
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1600&q=80',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 2,
    title: 'Luxury Spa & Relaxation Lounge',
    image_url:
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=80',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 3,
    title: 'Precision Hair & Beauty Care',
    image_url:
      'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1600&q=80',
    is_active: true,
    sort_order: 3,
  },
];

export const resolveHeroImageUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${BACKEND_URL}${normalized}`;
};

export const homepageHeroApi = {
  getPublic: () =>
    request<{ success: boolean; data: HeroBannerSlide[] }>('/homepage-hero/public', {
      method: 'GET',
    }),

  listAll: () =>
    request<{ success: boolean; data: HeroBannerSlide[] }>('/homepage-hero', {
      method: 'GET',
    }),

  create: (payload: { title: string; image_url: string; is_active: boolean; sort_order: number }) =>
    request<{ success: boolean; message: string; data: HeroBannerSlide }>('/homepage-hero', {
      method: 'POST',
      data: payload,
    }),

  update: (id: number, payload: { title: string; image_url: string; is_active: boolean; sort_order: number }) =>
    request<{ success: boolean; message: string }>(`/homepage-hero/${id}`, {
      method: 'PUT',
      data: payload,
    }),

  remove: (id: number) =>
    request<{ success: boolean; message: string }>(`/homepage-hero/${id}`, {
      method: 'DELETE',
    }),

  uploadImage: async (file: File): Promise<{ success: boolean; url: string }> => {
    const formData = new FormData();
    formData.append('image', file);
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('authToken') ||
      localStorage.getItem('jwt');
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${BACKEND_URL}/api/homepage-hero/upload`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Image upload failed');
    }
    return data;
  },
};
