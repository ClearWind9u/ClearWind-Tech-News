import fs from 'fs';
import path from 'path';
import {
  NewsDatabase,
} from '../types/news';
import clientPromise from './mongodb';
import { normalizeArticles } from './normalize_articles';

const LOCAL_DATA_FILE = path.join(process.cwd(), 'data', 'news.json');
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'clearwind_news'; // || on purpose: CI passes unset secrets as ''
const MONGODB_COLLECTION = 'articles';
/** About two weeks of news. The browser downloads this list to search and filter, so measure /api/feed before raising it. */
export const MAX_STORED_ARTICLES = 1000;

/** Validates a stored database blob article by article, so one bad record cannot hide the whole feed. */
function parseStoredDatabase(raw: unknown): NewsDatabase | null {
  if (!raw || typeof raw !== 'object') return null;
  const { lastUpdated, articles } = raw as { lastUpdated?: unknown; articles?: unknown };
  if (!Array.isArray(articles)) return null;
  const valid = normalizeArticles(articles);
  return {
    lastUpdated: typeof lastUpdated === 'string' ? lastUpdated : new Date().toISOString(),
    totalArticles: valid.length,
    articles: valid,
  };
}

/**
 * Reads the news database from the first configured backend that has data:
 * 1. MongoDB Atlas (MONGODB_URI)
 * 2. Upstash Redis / Vercel KV (UPSTASH_REDIS_REST_* or KV_REST_API_*)
 * 3. GitHub Gist (GIST_ID)
 * 4. data/news.json (always present; the default in production)
 * Every source goes through normalizeArticles.
 */

export async function getNewsDatabase(): Promise<NewsDatabase> {
  // 1. MongoDB Atlas (Production Document Database)
  if (clientPromise) {
    try {
      const client = await clientPromise;
      const db = client.db(MONGODB_DB_NAME);
      const collection = db.collection(MONGODB_COLLECTION);

      const docs = await collection
        .find({})
        .sort({ publishedAt: -1, hotScore: -1 })
        .limit(MAX_STORED_ARTICLES)
        .toArray();

      const articles = normalizeArticles(docs);
      if (articles.length > 0) {
        return {
          lastUpdated: new Date().toISOString(),
          totalArticles: articles.length,
          articles,
        };
      }
    } catch (error) {
      console.warn('[DB Layer] Failed to read from MongoDB Atlas:', error);
    }
  }

  // 2. Upstash Redis / Vercel KV (Fastest Serverless Cloud DB)
  const kvUrl = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const kvToken = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

  if (kvUrl && kvToken) {
    try {
      const response = await fetch(`${kvUrl}/get/clearwind_tech_news`, {
        headers: { Authorization: `Bearer ${kvToken}` },
        cache: 'no-store',
      });
      if (response.ok) {
        const json = await response.json();
        if (json.result) {
          const parsed = typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
          const stored = parseStoredDatabase(parsed);
          if (stored && stored.articles.length > 0) return stored;
        }
      }
    } catch (error) {
      console.warn('[DB Layer] Failed to read from Cloud KV:', error);
    }
  }

  // 3. GitHub Gist Database (Zero Setup Cloud Storage)
  const gistId = process.env.GIST_ID;
  const githubToken = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;

  if (gistId) {
    try {
      const headers: Record<string, string> = { 'User-Agent': 'ClearWind-Tech-Bot/2.0' };
      if (githubToken) headers.Authorization = `Bearer ${githubToken}`;

      const response = await fetch(`https://api.github.com/gists/${gistId}`, {
        headers,
        cache: 'no-store',
      });
      if (response.ok) {
        const gist = await response.json();
        const fileContent = gist.files?.['news.json']?.content;
        if (fileContent) {
          const stored = parseStoredDatabase(JSON.parse(fileContent));
          if (stored && stored.articles.length > 0) return stored;
        }
      }
    } catch (error) {
      console.warn('[DB Layer] Failed to read from GitHub Gist:', error);
    }
  }

  // 4. Fallback to local JSON file (Offline development seed)
  if (fs.existsSync(LOCAL_DATA_FILE)) {
    try {
      const raw = fs.readFileSync(LOCAL_DATA_FILE, 'utf-8');
      const stored = parseStoredDatabase(JSON.parse(raw));
      if (stored && stored.articles.length > 0) return stored;
    } catch (error) {
      console.warn('[DB Layer] Failed to parse local news.json:', error);
    }
  }

  return {
    lastUpdated: new Date().toISOString(),
    totalArticles: 0,
    articles: [],
  };
}

export async function saveNewsDatabase(db: NewsDatabase): Promise<boolean> {
  let savedToCloud = false;

  // 1. MongoDB Atlas (Bulk Upsert with unique index on id)
  if (clientPromise) {
    try {
      const client = await clientPromise;
      const mongoDb = client.db(MONGODB_DB_NAME);
      const collection = mongoDb.collection(MONGODB_COLLECTION);

      // Create compound indexes if not exists
      await collection.createIndex({ id: 1 }, { unique: true }).catch(() => {});
      await collection.createIndex({ publishedAt: -1, hotScore: -1 }).catch(() => {});
      await collection.createIndex({ category: 1, publishedAt: -1 }).catch(() => {});

      if (db.articles.length > 0) {
        const bulkOps = db.articles.map((article) => ({
          updateOne: {
            filter: { id: article.id },
            update: { $set: article },
            upsert: true,
          },
        }));

        await collection.bulkWrite(bulkOps, { ordered: false });
        console.log(`[DB Layer] Successfully synced ${db.articles.length} articles to MongoDB Atlas!`);
        savedToCloud = true;
      }
    } catch (error) {
      console.warn('[DB Layer] Failed to save to MongoDB Atlas:', error);
    }
  }

  // 2. Upstash Redis / Vercel KV (Zero Git Commits needed!)
  const kvUrl = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const kvToken = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

  if (kvUrl && kvToken) {
    try {
      const payload = JSON.stringify(db);
      const response = await fetch(`${kvUrl}/set/clearwind_tech_news`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kvToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([payload]),
      });
      if (response.ok) {
        console.log('[DB Layer] Successfully saved to Cloud KV (0 Git commits needed)!');
        savedToCloud = true;
      }
    } catch (error) {
      console.warn('[DB Layer] Failed to save to Cloud KV:', error);
    }
  }

  // 3. GitHub Gist Database Update (Zero Git Commits needed!)
  const gistId = process.env.GIST_ID;
  const githubToken = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;

  if (gistId && githubToken) {
    try {
      const response = await fetch(`https://api.github.com/gists/${gistId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${githubToken}`,
          'User-Agent': 'ClearWind-Tech-Bot/2.0',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          description: `ClearWind Tech News Database - Updated ${new Date().toISOString()}`,
          files: {
            'news.json': {
              content: JSON.stringify(db, null, 2),
            },
          },
        }),
      });
      if (response.ok) {
        console.log('[DB Layer] Successfully saved to GitHub Gist DB (0 Git commits needed)!');
        savedToCloud = true;
      }
    } catch (error) {
      console.warn('[DB Layer] Failed to save to GitHub Gist DB:', error);
    }
  }

  // 4. Local JSON Fallback (Preserved for offline dev / seed when no Cloud DB is configured)
  try {
    fs.mkdirSync(path.dirname(LOCAL_DATA_FILE), { recursive: true });
    const activeDb: NewsDatabase = {
      lastUpdated: db.lastUpdated,
      totalArticles: Math.min(db.articles.length, MAX_STORED_ARTICLES),
      articles: db.articles.slice(0, MAX_STORED_ARTICLES),
    };
    fs.writeFileSync(LOCAL_DATA_FILE, JSON.stringify(activeDb, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('[DB Layer] Error writing local JSON backup:', error);
    return savedToCloud;
  }
}
