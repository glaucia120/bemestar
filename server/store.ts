import fs from 'fs';
import path from 'path';
import type {
  Article,
  Book,
  Category,
  ContactMessage,
  SiteSettings,
} from '../shared/types.ts';
import { INITIAL_ARTICLES } from '../src/data/articles.ts';
import { INITIAL_BOOKS } from '../src/data/books.ts';
import { INITIAL_CATEGORIES } from '../src/data/categories.ts';
import { INITIAL_SITE_SETTINGS } from '../src/data/site.ts';

export interface StoredAdminCredential {
  id: string;
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface DataStore {
  books: Book[];
  categories: Category[];
  articles: Article[];
  settings: SiteSettings;
  messages: ContactMessage[];
  adminCredential: StoredAdminCredential | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

function createInitialStore(): DataStore {
  return {
    books: INITIAL_BOOKS,
    categories: INITIAL_CATEGORIES,
    articles: INITIAL_ARTICLES,
    settings: INITIAL_SITE_SETTINGS,
    messages: [],
    adminCredential: null,
  };
}

let cachedStore: DataStore | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): DataStore {
  if (cachedStore) return cachedStore;
  ensureDataDir();

  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DataStore>;
      cachedStore = {
        books: Array.isArray(parsed.books) ? parsed.books : INITIAL_BOOKS,
        categories: Array.isArray(parsed.categories) ? parsed.categories : INITIAL_CATEGORIES,
        articles: Array.isArray(parsed.articles) ? parsed.articles : INITIAL_ARTICLES,
        settings: parsed.settings
          ? { ...INITIAL_SITE_SETTINGS, ...parsed.settings }
          : INITIAL_SITE_SETTINGS,
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        adminCredential: parsed.adminCredential ?? null,
      };
      return cachedStore;
    } catch {
      // Fallback safely to local seed modules if store file cannot be parsed
    }
  }

  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: DataStore): void {
  ensureDataDir();
  cachedStore = store;
  const tempPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function isArticlePubliclyVisible(article: Article, nowMs = Date.now()): boolean {
  if (article.status === 'published') return true;
  if (article.status === 'scheduled' && article.published_at) {
    const t = new Date(article.published_at).getTime();
    return !Number.isNaN(t) && t <= nowMs;
  }
  return false;
}
