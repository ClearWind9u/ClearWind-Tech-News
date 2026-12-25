import { ImageResponse } from 'next/og';
import { getNewsDatabase } from '@/lib/db';
import { LOGO_DATA_URI, WIND_DATA_URI } from '@/lib/og_brand';
import { SITE_HOST } from '@/lib/site';
import { getCategoryLabel } from '@/types/news';

export const revalidate = 3600;
export const contentType = 'image/png';
export const size = { width: 1200, height: 630 };

const CATEGORY_COLORS: Record<string, string> = {
  'AI & Machine Learning': '#C4B5FD',
  'Software Engineering': '#6EE7B7',
  'DevOps & Cloud': '#7DD3FC',
  Cybersecurity: '#FDA4AF',
  'Mobile & Web': '#67E8F9',
  'Tech Trends & Startups': '#FCD34D',
};

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = await getNewsDatabase()
    .then((db) => db.articles.find((a) => a.id === id))
    .catch((error: unknown) => {
      console.error('[opengraph-image] Failed to load the article:', error);
      return undefined;
    });
  const title = clip(article?.title_vi || article?.title_en || 'Tin công nghệ cho lập trình viên', 110);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 72px 92px', background: '#062A24', color: '#F8FAFC' }}>
        <img src={WIND_DATA_URI} width={1200} height={630} alt="" style={{ position: 'absolute', left: 0, top: 0 }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 36, fontWeight: 700 }}>
            <img src={LOGO_DATA_URI} width={72} height={72} alt="" />
            ClearWind
          </div>
          {article && (
            <div style={{ display: 'flex', fontSize: 26, color: CATEGORY_COLORS[article.category] ?? '#FCD34D' }}>{getCategoryLabel(article.category, 'vi')}</div>
          )}
        </div>
        <div style={{ display: 'flex', fontSize: title.length > 70 ? 50 : 62, fontWeight: 700, lineHeight: 1.22, letterSpacing: -1 }}>{title}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#A7F3D0' }}>
          <span>{article ? `${article.sourceName} · ${article.readTimeMinutes} phút đọc` : ''}</span>
          <span style={{ color: '#94A3B8' }}>{SITE_HOST}</span>
        </div>
      </div>
    ),
    size
  );
}
