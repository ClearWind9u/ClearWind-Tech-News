/** Copy of public/icon.svg for generated images (the edge runtime cannot read files); kept equal by og_brand.test.ts. */
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <clipPath id="r"><rect x="50" width="50" height="100"/></clipPath>
  <rect width="100" height="100" rx="24" fill="#062A24"/>
  <g transform="rotate(12 50 50)">
    <path d="M52 70c-1 9 13 9 11 17s-16 7-15-1 9-5 8 0" fill="none" stroke="#22D3EE" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 14L79 40L50 71L21 40Z" fill="#6EE7B7" stroke="#6EE7B7" stroke-width="11" stroke-linejoin="round"/>
    <path clip-path="url(#r)" d="M50 14L79 40L50 71L21 40Z" fill="#10B981" stroke="#10B981" stroke-width="11" stroke-linejoin="round"/>
    <rect x="36" y="32" width="8" height="15" rx="4" fill="#062A24"/>
    <rect x="56" y="32" width="8" height="15" rx="4" fill="#062A24"/>
  </g>
</svg>`;

export const LOGO_DATA_URI = `data:image/svg+xml,${encodeURIComponent(LOGO_SVG)}`;

/** Wind streaks behind the text of share images. */
export const WIND_DATA_URI = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" fill="none" stroke="#14584A" stroke-width="4" stroke-linecap="round"><path d="M-20 40C200 0 380 60 640 26s400-20 600 10"/><path d="M-20 572c260-30 420 34 700 6s340-24 540 14"/><path d="M-20 606c300 20 460-24 720-4s360 16 520-10"/></svg>'
)}`;
