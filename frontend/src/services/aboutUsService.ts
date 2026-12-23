import { request, BACKEND_URL } from './apiService';

export interface CoreValueItem {
  id: string;
  title: string;
  description: string;
  highlighted?: boolean;
}

export interface JourneyMilestone {
  id: string;
  year: string;
  title: string;
  description: string;
  images: string[];
}

export interface AwardItem {
  id: string;
  title: string;
  year: string;
}

export interface AboutUsContent {
  hero: {
    title_prefix: string;
    title_accent: string;
    intro_note: string;
    lead_paragraph: string;
    body_paragraph: string;
    hero_image: string;
  };
  core_values: CoreValueItem[];
  journey_milestones: JourneyMilestone[];
  our_space: {
    title: string;
    paragraph_1: string;
    paragraph_2: string;
    images: string[];
  };
  awards: AwardItem[];
}

export const DEFAULT_ABOUT_US: AboutUsContent = {
  hero: {
    title_prefix: 'Excellence as a',
    title_accent: 'New Standard.',
    intro_note:
      'Salon Management System unites luxury hair styling, rejuvenating spa rituals, skincare, and precision grooming in one welcoming sanctuary.',
    lead_paragraph:
      'Born from a simple idea that beauty & self-care should be intentional and not rushed, our salon is the culmination of over 10 years of industry experience.',
    body_paragraph:
      'What began as a deep passion for self-expression and refined artistry has grown into a premier destination where international standards of luxury meet effortless digital booking and personalized care for every guest.',
    hero_image:
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
  },
  core_values: [
    {
      id: 'val-1',
      title: 'Process Driven Excellence',
      description:
        'Great results start with the right process, from personalized consultation to flawless execution.',
      highlighted: false,
    },
    {
      id: 'val-2',
      title: 'Intentional Detail',
      description:
        'Every style, facial treatment, and finish is intentional because details define the final outcome.',
      highlighted: false,
    },
    {
      id: 'val-3',
      title: 'Spa & Wellness Harmony',
      description:
        'We blend modern beauty artistry with restorative spa rituals for complete calm and relaxation.',
      highlighted: false,
    },
    {
      id: 'val-4',
      title: 'Holistic Confidence',
      description:
        'Confidence is the ultimate goal, achieved by elevating natural beauty while maintaining hair and skin health.',
      highlighted: false,
    },
    {
      id: 'val-5',
      title: 'Commitment to Quality',
      description:
        'We believe true beauty is achieved through patience, expertise, and a commitment to excellence from prep to perfection.',
      highlighted: true,
    },
  ],
  journey_milestones: [
    {
      id: 'ms-1',
      year: '2011',
      title: 'The Vision',
      description:
        'We embarked on a mission to redefine the salon and spa experience, blending artistry with an intentional, unhurried approach to beauty and wellness.',
      images: [
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-2',
      year: '2014',
      title: 'Expanding the Craft',
      description:
        'Building on a growing reputation for excellence, we expanded our studio with dedicated spa suites, bridal styling rooms, and nail artistry stations.',
      images: [
        'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-3',
      year: '2018',
      title: 'Global Standards',
      description:
        'Drawing on years of international training and modern salon techniques, we established a recognized benchmark for luxury beauty, facials, and grooming.',
      images: [
        'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-4',
      year: '2021',
      title: 'Innovation & Education',
      description:
        'We launched our specialized training and digital queue platform, empowering our stylists and spa therapists to deliver seamless, punctual care.',
      images: [
        'https://images.unsplash.com/photo-1522337094846-8a818192de1f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-5',
      year: '2025',
      title: 'From Prep to Perfection',
      description:
        'Today, we continue our legacy of excellence with a refreshed sanctuary and smart online booking, ensuring every guest leaves feeling effortlessly radiant.',
      images: [
        'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=900&q=80',
      ],
    },
  ],
  our_space: {
    title: 'Our Space',
    paragraph_1:
      'Salon Management System powers a refined beauty destination where luxury meets comfort. Designed to feel elevated yet welcoming, our space is a sanctuary where clients can escape the rush of everyday life to unwind, recharge, and feel fully restored.',
    paragraph_2:
      'Every corner of our salon reflects our commitment to excellence, hygiene, and high-end aesthetics.',
    images: [
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  awards: [
    { id: 'aw-1', title: 'Best Beauty & Spa Salon', year: '2023' },
    { id: 'aw-2', title: 'Excellence in Service', year: '2021' },
    { id: 'aw-3', title: 'Innovation Award', year: '2024' },
    { id: 'aw-4', title: 'Top Rated 5/5', year: '2025' },
  ],
};

export const resolveAboutImageUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${BACKEND_URL}${normalized}`;
};

export interface AboutUsRecord {
  id: number;
  title: string;
  is_active: boolean;
  content: AboutUsContent;
  created_at?: string;
  updated_at?: string;
}

export const aboutUsApi = {
  getPublic: () =>
    request<{ success: boolean; data: AboutUsContent; profile_id?: number | null; title?: string; updated_at?: string }>('/about-us/public', {
      method: 'GET',
    }),

  listAll: () =>
    request<{ success: boolean; data: AboutUsRecord[] }>('/about-us', {
      method: 'GET',
    }),

  create: (payload: { title: string; is_active: boolean; content: AboutUsContent }) =>
    request<{ success: boolean; message: string; data: AboutUsRecord }>('/about-us', {
      method: 'POST',
      data: payload,
    }),

  update: (content: AboutUsContent) =>
    request<{ success: boolean; message: string; data: AboutUsContent }>('/about-us', {
      method: 'PUT',
      data: { content },
    }),

  updateById: (id: number, payload: { title: string; is_active: boolean; content: AboutUsContent }) =>
    request<{ success: boolean; message: string; data: AboutUsRecord }>(`/about-us/${id}`, {
      method: 'PUT',
      data: payload,
    }),

  activate: (id: number) =>
    request<{ success: boolean; message: string }>(`/about-us/${id}/activate`, {
      method: 'PATCH',
    }),

  remove: (id: number) =>
    request<{ success: boolean; message: string }>(`/about-us/${id}`, {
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
    const res = await fetch(`${BACKEND_URL}/api/about-us/upload`, {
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
