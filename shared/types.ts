export type BookStatus = 'published' | 'draft';
export type ArticleStatus = 'draft' | 'published' | 'scheduled';

export interface Book {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  category: string;
  short_description: string;
  commercial_description: string;
  content_presentation: string;
  themes: string[];
  target_audience: string[];
  reading_benefits: string[];
  cover_url: string;
  cover_theme: 'forest' | 'navy' | 'sage';
  amazon_url: string;
  google_play_url: string;
  display_order: number;
  status: BookStatus;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  display_order: number;
}

export interface Article {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image_url: string;
  category_id: string;
  author_name: string;
  published_at: string | null;
  status: ArticleStatus;
  seo_title: string;
  seo_description: string;
  keywords: string[];
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  brand_name: string;
  slogan: string;
  institutional_description: string;
  contact_email: string;
  canonical_url: string;
  author_photo_url: string;
  social_instagram: string;
  social_facebook: string;
  social_youtube: string;
  social_linkedin: string;
  seo_default_title: string;
  seo_default_description: string;
  default_og_image_url: string;
  updated_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'admin';
}

export interface DashboardStats {
  totalBooks: number;
  publishedBooks: number;
  totalArticles: number;
  publishedArticles: number;
  draftArticles: number;
  scheduledArticles: number;
  unreadMessages: number;
}

export function slugifyPtBr(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isSafeExternalUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  return isSafeExternalUrl(trimmed);
}

export function formatDatePtBr(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function estimateReadingMinutes(html: string): number {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return 1;
  const words = plain.split(' ').length;
  return Math.max(1, Math.round(words / 200));
}
