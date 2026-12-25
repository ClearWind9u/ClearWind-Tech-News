import { ImageResponse } from 'next/og';
import { LOGO_DATA_URI } from '@/lib/og_brand';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** iOS ignores SVG home-screen icons and rounds the corners itself, so the background fills the square. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#062A24' }}>
        <img src={LOGO_DATA_URI} width={180} height={180} alt="" />
      </div>
    ),
    size
  );
}
