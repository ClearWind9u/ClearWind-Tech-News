/** UI strings of the brand elements. Both languages must have the same keys (checked by the type below). */
const vi = {
  mascotName: 'Sáo, linh vật cánh diều của ClearWind',
  mascotPlay: 'Bấm để Sáo nhào lộn',
  motionOff: 'Tắt chuyển động',
  motionOn: 'Bật chuyển động',
};

const en: Record<keyof typeof vi, string> = {
  mascotName: 'Sáo, the ClearWind kite mascot',
  mascotPlay: 'Click to make Sáo do a loop',
  motionOff: 'Turn motion off',
  motionOn: 'Turn motion on',
};

export const brandStrings = { vi, en };
