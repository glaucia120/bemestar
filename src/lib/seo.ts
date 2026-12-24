import { useEffect } from 'react';

export interface SeoConfig {
  title: string;
  description: string;
  path: string;
  canonicalBase: string;
  ogType?: 'website' | 'article' | 'book' | 'profile';
  ogImage?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string): void {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
}

export function usePageSeo(config: SeoConfig): void {
  useEffect(() => {
    const base = (config.canonicalBase || 'https://glauciafreitas.vercel.app').replace(/\/+$/, '');
    const normalizedPath = config.path.startsWith('/') ? config.path : `/${config.path}`;
    const canonicalUrl = `${base}${normalizedPath}`;
    const imageUrl = config.ogImage
      ? config.ogImage.startsWith('http')
        ? config.ogImage
        : `${base}${config.ogImage.startsWith('/') ? '' : '/'}${config.ogImage}`
      : '';

    document.title = config.title;
    setMeta('name', 'description', config.description);
    setMeta('name', 'robots', config.noindex ? 'noindex, nofollow' : 'index, follow');
    setCanonical(canonicalUrl);

    setMeta('property', 'og:type', config.ogType || 'website');
    setMeta('property', 'og:site_name', 'Glaucia Freitas — Autora');
    setMeta('property', 'og:locale', 'pt_BR');
    setMeta('property', 'og:title', config.title);
    setMeta('property', 'og:description', config.description);
    setMeta('property', 'og:url', canonicalUrl);
    if (imageUrl) {
      setMeta('property', 'og:image', imageUrl);
      setMeta('name', 'twitter:image', imageUrl);
    }

    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', config.title);
    setMeta('name', 'twitter:description', config.description);

    // Replace dynamic JSON-LD structured data cleanly
    document.querySelectorAll('script[data-editorial-jsonld="true"]').forEach((node) => node.remove());
    if (config.jsonLd) {
      const items = Array.isArray(config.jsonLd) ? config.jsonLd : [config.jsonLd];
      items.forEach((item) => {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-editorial-jsonld', 'true');
        script.textContent = JSON.stringify(item);
        document.head.appendChild(script);
      });
    }
  }, [
    config.title,
    config.description,
    config.path,
    config.canonicalBase,
    config.ogType,
    config.ogImage,
    config.noindex,
    config.jsonLd,
  ]);
}
