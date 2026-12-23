import { request, BACKEND_URL } from './apiService';

export type GalleryLayoutSize = 'standard' | 'featured_tall' | 'trend_wide';

export interface GalleryItem {
  id?: number;
  title: string;
  category: string;
  caption?: string | null;
  image_url: string;
  layout_size?: GalleryLayoutSize;
  badge_label?: string | null;
  is_active?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 1,
    title: 'Effortless Transformation',
    category: 'Hair Styling',
    caption: 'Natural movement, luminous curls, and bespoke salon styling.',
    image_url:
      'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=1200&q=80',
    layout_size: 'featured_tall',
    badge_label: null,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 2,
    title: 'Sharp, Clean Cut',
    category: 'Hair Styling',
    caption: 'Precision layering and effortless movement crafted for every texture.',
    image_url:
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: true,
    sort_order: 2,
  },
  {
    id: 3,
    title: 'Bold Expression',
    category: 'Braids & Texture',
    caption: 'Intentional artistry and protective styling with a luminous finish.',
    image_url:
      'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: true,
    sort_order: 3,
  },
  {
    id: 4,
    title: 'Modern Flow',
    category: 'Braids & Texture',
    caption: 'Signature textured waves and modern salon artistry built for confidence.',
    image_url:
      'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=1400&q=80',
    layout_size: 'trend_wide',
    badge_label: 'TREND',
    is_active: true,
    sort_order: 4,
  },
  {
    id: 5,
    title: 'Luminous Spa Ritual',
    category: 'Spa & Facials',
    caption: 'Restorative facials and botanical hydration in a serene sanctuary.',
    image_url:
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: true,
    sort_order: 5,
  },
  {
    id: 6,
    title: 'Luxury Nail Artistry',
    category: 'Pedicure & Manicure',
    caption: 'Delicate gel sculpting and glossy finishes tailored to your style.',
    image_url:
      'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: true,
    sort_order: 6,
  },
  {
    id: 7,
    title: 'Bridal & Glam Radiance',
    category: 'Bridal & Makeup',
    caption: 'Soft-focus editorial glow designed to last from prep to celebration.',
    image_url:
      'https://images.unsplash.com/photo-1522337094846-8a818192de1f?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: true,
    sort_order: 7,
  },
];

export const resolveGalleryImageUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${BACKEND_URL}${normalized}`;
};

export const galleryApi = {
  getPublic: () =>
    request<{ success: boolean; data: GalleryItem[] }>('/gallery/public', {
      method: 'GET',
    }),

  listAll: () =>
    request<{ success: boolean; data: GalleryItem[] }>('/gallery', {
      method: 'GET',
    }),

  create: (payload: {
    title: string;
    category: string;
    caption?: string;
    image_url: string;
    layout_size?: GalleryLayoutSize;
    badge_label?: string;
    is_active: boolean;
    sort_order: number;
  }) =>
    request<{ success: boolean; message: string; data: GalleryItem }>('/gallery', {
      method: 'POST',
      data: payload,
    }),

  update: (
    id: number,
    payload: {
      title: string;
      category: string;
      caption?: string;
      image_url: string;
      layout_size?: GalleryLayoutSize;
      badge_label?: string;
      is_active: boolean;
      sort_order: number;
    }
  ) =>
    request<{ success: boolean; message: string }>(`/gallery/${id}`, {
      method: 'PUT',
      data: payload,
    }),

  remove: (id: number) =>
    request<{ success: boolean; message: string }>(`/gallery/${id}`, {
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
    const res = await fetch(`${BACKEND_URL}/api/gallery/upload`, {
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
