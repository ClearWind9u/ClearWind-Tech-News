import { ImageResponse } from 'next/og';
import { LOGO_DATA_URI, WIND_DATA_URI } from '@/lib/og_brand';
import { SITE_HOST } from '@/lib/site';

export const runtime = 'edge';
export const alt = 'ClearWind Tech News - Bản tin công nghệ song ngữ, tóm tắt 3 ý';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 64, padding: '0 88px', background: '#062A24', color: '#F8FAFC' }}>
        <img src={WIND_DATA_URI} width={1200} height={630} alt="" style={{ position: 'absolute', left: 0, top: 0 }} />
        <img src={LOGO_DATA_URI} width={340} height={340} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: -3 }}>ClearWind</div>
          <div style={{ marginTop: 16, fontSize: 36, lineHeight: 1.35, color: '#A7F3D0' }}>Tin công nghệ cho lập trình viên, tóm tắt 3 ý, song ngữ Việt Anh</div>
          <div style={{ marginTop: 40, fontSize: 24, color: '#94A3B8' }}>{SITE_HOST}</div>
        </div>
      </div>
    ),
    size
  );
}
