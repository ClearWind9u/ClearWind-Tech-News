import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Proxies Google Translate's text-to-speech endpoint (no API key, free).
 * Unofficial endpoint: it can change or rate-limit without notice; the client falls back to Web Speech.
 */
const MAX_TTS_CHARS = 200; // upstream limit per request

export async function GET(request: NextRequest) {
  // Only our own pages may use the proxy. Browsers send Sec-Fetch-Site on every request; other
  // websites get "cross-site" and scripts/curl usually send nothing, so both are refused.
  // (Not a hard guarantee against a determined client, but it stops casual reuse of the endpoint.)
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite !== 'same-origin' && fetchSite !== 'same-site') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const text = searchParams.get('text')?.trim();
    const lang = searchParams.get('lang') === 'en' ? 'en' : 'vi';

    if (!text) {
      return NextResponse.json({ error: 'Text parameter is required' }, { status: 400 });
    }

    const cleanText = text.slice(0, MAX_TTS_CHARS);

    const googleTtsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(
      cleanText
    )}`;

    const response = await fetch(googleTtsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
    });

    if (!response.ok) {
      console.warn(`[api/tts] Upstream responded ${response.status}`);
      return NextResponse.json({ error: 'Speech service unavailable' }, { status: 502 });
    }

    const audioBuffer = await response.arrayBuffer();

    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
      },
    });
  } catch (error) {
    console.error('[api/tts] Failed to synthesize speech:', error);
    return NextResponse.json({ error: 'Failed to synthesize speech' }, { status: 500 });
  }
}
