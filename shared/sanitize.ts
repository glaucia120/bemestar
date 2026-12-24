/**
 * Allowlist HTML sanitizer for editorial article content.
 * Runs on both server write and client render to prevent XSS while preserving
 * rich editorial formatting (headings, bold/italic, lists, blockquotes, links, figures).
 */

const ALLOWED_TAGS = new Set([
  'h2',
  'h3',
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'ul',
  'ol',
  'li',
  'blockquote',
  'figure',
  'figcaption',
  'img',
  'a',
  'hr',
]);

const VOID_TAGS = new Set(['br', 'img', 'hr']);

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  if (trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeImgSrc(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function getAttr(attrString: string, name: string): string {
  const regex = new RegExp(
    `\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\\x60]+))`,
    'i'
  );
  const match = regex.exec(attrString);
  if (!match) return '';
  return (match[1] ?? match[2] ?? match[3] ?? '').trim();
}

export function sanitizeEditorialHtml(input: string): string {
  if (!input || typeof input !== 'string') return '';

  // Remove script/style/iframe/object/embed blocks including contents
  let cleaned = input.replace(
    /<\s*(script|style|iframe|object|embed|svg|math|form|input|textarea|button|select)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ''
  );
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, '');

  // Rewrite tags strictly by allowlist
  cleaned = cleaned.replace(/<\s*(\/?)\s*([a-zA-Z0-9-]+)([^>]*)>/g, (_full, slash, rawTag, rawAttrs) => {
    const tag = String(rawTag).toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      return '';
    }
    if (slash === '/') {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }

    if (tag === 'br' || tag === 'hr') {
      return `<${tag} />`;
    }

    if (tag === 'a') {
      const safeHref = sanitizeHref(getAttr(rawAttrs, 'href'));
      if (!safeHref) return '<a>';
      const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
      const rel = isExternal ? ' rel="noopener noreferrer" target="_blank"' : '';
      return `<a href="${escapeAttr(safeHref)}"${rel}>`;
    }

    if (tag === 'img') {
      const safeSrc = sanitizeImgSrc(getAttr(rawAttrs, 'src'));
      if (!safeSrc) return '';
      const alt = escapeAttr(getAttr(rawAttrs, 'alt').slice(0, 240));
      return `<img src="${escapeAttr(safeSrc)}" alt="${alt}" loading="lazy" referrerpolicy="no-referrer" />`;
    }

    return `<${tag}>`;
  });

  return cleaned.trim();
}
