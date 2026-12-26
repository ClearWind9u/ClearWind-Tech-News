/** Leaves room below the 200 characters /api/tts sends in one request. */
const MAX_PART_LENGTH = 180;

/** Acronyms the Vietnamese voice misreads, spelled the way Vietnamese developers say them. */
const IT_ABBREVIATIONS_VI: Record<string, string> = {
  // Common Developer Acronyms - Pronounced naturally in Vietnamese tech jargon
  '\\bAPIs\\b': 'các ây pi ai',
  '\\bAPI\\b': 'ây pi ai',
  '\\bA\\.I\\b': 'ây ai',
  '\\bAI\\b': 'ây ai',
  '\\bUI/UX\\b': 'du ai, du ích',
  '\\bUI\\b': 'du ai',
  '\\bUX\\b': 'du ích',
  '\\bCI/CD\\b': 'xi ai, xi đi',
  '\\bAWS\\b': 'ây đắp bờ liu ét',
  '\\bGCP\\b': 'gi xi pi',
  '\\bSQL\\b': 'ét quy eo',
  '\\bNoSQL\\b': 'nô ét quy eo',
  '\\bLLMs\\b': 'các mô hình eo eo em',
  '\\bLLM\\b': 'eo eo em',
  '\\bGPUs\\b': 'các chip gi pi u',
  '\\bGPU\\b': 'gi pi u',
  '\\bCPUs\\b': 'các chip xi pi u',
  '\\bCPU\\b': 'xi pi u',
  '\\bNPUs\\b': 'các chip en pi u',
  '\\bNPU\\b': 'en pi u',
  '\\bSDKs\\b': 'các bộ ét đê ca',
  '\\bSDK\\b': 'ét đê ca',
  '\\bIDE\\b': 'ai đi i',
  '\\bCLI\\b': 'xi eo ai',
  '\\bGUI\\b': 'gui',
  '\\bSaaS\\b': 'sa-át',
  '\\bPaaS\\b': 'pa-át',
  '\\bIaaS\\b': 'ai-át',
  '\\bIoT\\b': 'ai ô ti',
  '\\bVR\\b': 'thực tế ảo vi a',
  '\\bAR\\b': 'thực tế tăng cường ây a',
  '\\bPRs\\b': 'các pu rí quét',
  '\\bPR\\b': 'pu rí quét',
  '\\bIPv6\\b': 'ai pi v6',
  '\\bIPv4\\b': 'ai pi v4',
  '\\bIP\\b': 'ai pi',
  '\\bURLs\\b': 'các đường dẫn u rờ lờ',
  '\\bURL\\b': 'đường dẫn u rờ lờ',
  '\\bHTTPS\\b': 'hát tê tê pê ét',
  '\\bHTTP\\b': 'hát tê tê pê',
  '\\bDNS\\b': 'đê en ét',
  '\\bmacOS\\b': 'mác ô ét',
  '\\biOS\\b': 'ai ô ét',
  '\\bOS\\b': 'ô ét',
  '\\bK8s\\b': 'Kubernetes',
  '\\bDevOps\\b': 'Đép-ọp',
  '\\bOpenAI\\b': 'Open ây ai',
  '\\bDeepSeek\\b': 'Đíp-xích',
  '\\bChatGPT\\b': 'Chát di pi ti',
  '\\bGPT-4o\\b': 'di pi ti bốn ô',
  '\\bGPT-4\\b': 'di pi ti bốn',
  '\\bGPT-3\\.5\\b': 'di pi ti ba chấm năm',
  '\\bGPT\\b': 'di pi ti',
  '\\bNode\\.js\\b': 'Node JS',
  '\\bNext\\.js\\b': 'Next JS',
  '\\bVue\\.js\\b': 'Vue JS',
  '\\bReact\\.js\\b': 'React JS',
  '\\bGitHub\\b': 'Gít-hắp',
  '\\bGitLab\\b': 'Gít-láp',
  '\\bSSD\\b': 'ét ét đê',
  '\\bHDD\\b': 'hát đê đê',
  '\\bRAM\\b': 'ram',
  '\\bROM\\b': 'rom',
  '\\b24/7\\b': 'hai mươi bốn trên bảy',

  // Currency & Quantities
  '\\$([0-9]+(?:[\\.,][0-9]+)?)\\s*B\\b': '$1 tỷ đô la',
  '\\$([0-9]+(?:[\\.,][0-9]+)?)\\s*M\\b': '$1 triệu đô la',
  '\\$([0-9]+(?:[\\.,][0-9]+)?)\\s*K\\b': '$1 nghìn đô la',
  '\\$([0-9]+)': '$1 đô la',
  '([0-9]+)%': '$1 phần trăm',
  '\\bv([0-9]+)\\.([0-9]+)\\b': 'phiên bản $1 chấm $2',
};

const IT_ABBREVIATIONS_EN: Record<string, string> = {
  '\\bAPIs\\b': 'A-P-Is',
  '\\bAPI\\b': 'A-P-I',
  '\\bAWS\\b': 'A-W-S',
  '\\bGCP\\b': 'G-C-P',
  '\\bUI/UX\\b': 'U-I and U-X',
  '\\bUI\\b': 'U-I',
  '\\bUX\\b': 'U-X',
  '\\bCI/CD\\b': 'C-I, C-D',
  '\\bLLMs\\b': 'L-L-Ms',
  '\\bLLM\\b': 'L-L-M',
  '\\bGPUs\\b': 'G-P-Us',
  '\\bGPU\\b': 'G-P-U',
  '\\bCPUs\\b': 'C-P-Us',
  '\\bCPU\\b': 'C-P-U',
  '\\bSQL\\b': 'S-Q-L',
  '\\bNoSQL\\b': 'No-S-Q-L',
  '\\bSDKs\\b': 'S-D-Ks',
  '\\bSDK\\b': 'S-D-K',
  '\\bIDE\\b': 'I-D-E',
  '\\bCLI\\b': 'C-L-I',
  '\\bGUI\\b': 'G-U-I',
  '\\bK8s\\b': 'Kubernetes',
  '\\bNode\\.js\\b': 'Node J-S',
  '\\bNext\\.js\\b': 'Next J-S',
  '\\bVue\\.js\\b': 'Vue J-S',
  '\\bReact\\.js\\b': 'React J-S',
  '\\b24/7\\b': 'twenty-four seven',
  '\\$([0-9]+(?:[\\.,][0-9]+)?)\\s*B\\b': '$1 billion dollars',
  '\\$([0-9]+(?:[\\.,][0-9]+)?)\\s*M\\b': '$1 million dollars',
  '\\$([0-9]+(?:[\\.,][0-9]+)?)\\s*K\\b': '$1 thousand dollars',
  '\\$([0-9]+)': '$1 dollars',
  '([0-9]+)%': '$1 percent',
  '\\bv([0-9]+)\\.([0-9]+)\\b': 'version $1 point $2',
};

/** Plain, speakable text: no markup, acronyms and symbols spelled out. */
function normalizeTextForSpeech(text: string, lang: 'vi' | 'en'): string {
  if (!text) return '';
  let normalized = text;

  // Clean markdown and HTML remnants
  normalized = normalized
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[ATTACH\]/gi, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  const dict = lang === 'vi' ? IT_ABBREVIATIONS_VI : IT_ABBREVIATIONS_EN;

  for (const [pattern, replacement] of Object.entries(dict)) {
    const regex = new RegExp(pattern, 'g');
    normalized = normalized.replace(regex, replacement);
  }

  // Replace remaining technical symbols with natural speech pauses
  normalized = normalized
    .replace(/&/g, lang === 'vi' ? ' và ' : ' and ')
    .replace(/\+/g, lang === 'vi' ? ' cộng ' : ' plus ')
    .replace(/\//g, lang === 'vi' ? ' hoặc ' : ' or ')
    .replace(/\s+/g, ' ')
    .trim();

  // A comma after "Điểm thứ nhất" gives the voice a short pause.
  if (lang === 'vi') normalized = normalized.replace(/^(Điểm thứ (?:nhất|hai|ba|\d+)):\s*/i, '$1, ');

  return normalized;
}

/** Splits at sentences, then clauses, then words, so the pauses fall in natural places. */
function splitIntoAudioChunks(text: string, maxLength = MAX_PART_LENGTH): string[] {
  if (!text) return [];
  if (text.length <= maxLength) return [text];

  // 1. Split on major sentence terminators (. ! ?)
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    if ((current + ' ' + s).trim().length <= maxLength) {
      current = current ? (current + ' ' + s).trim() : s.trim();
    } else {
      if (current) chunks.push(current);

      if (s.length <= maxLength) {
        current = s.trim();
      } else {
        // 2. Sentence is longer than maxLength -> split on clause boundaries (commas, semicolons, dashes)
        const clauses = s.split(/(?<=[,;–—])\s+/).filter((c) => c.trim().length > 0);
        let subCurrent = '';

        for (const c of clauses) {
          if ((subCurrent + ' ' + c).trim().length <= maxLength) {
            subCurrent = subCurrent ? (subCurrent + ' ' + c).trim() : c.trim();
          } else {
            if (subCurrent) chunks.push(subCurrent);

            if (c.length <= maxLength) {
              subCurrent = c.trim();
            } else {
              // 3. Clause still too long -> split on words
              const words = c.split(' ');
              let wordCurrent = '';
              for (const w of words) {
                if ((wordCurrent + ' ' + w).trim().length <= maxLength) {
                  wordCurrent = wordCurrent ? (wordCurrent + ' ' + w).trim() : w;
                } else {
                  if (wordCurrent) chunks.push(wordCurrent);
                  wordCurrent = w;
                }
              }
              subCurrent = wordCurrent;
            }
          }
        }
        current = subCurrent;
      }
    }
  }

  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text.slice(0, maxLength)];
}

export interface SpeechPart {
  text: string;
  /** Summary point this belongs to; -1 for the headline, null for the ending. */
  pointIndex: number | null;
}

interface SpokenStory {
  title: string;
  points: readonly string[];
  sourceName: string;
}

/** Everything the voice says for one story, in order. */
export function buildSpeechScript({ title, points, sourceName }: SpokenStory, lang: 'vi' | 'en'): SpeechPart[] {
  const isVi = lang === 'vi';
  const say = (text: string, pointIndex: number | null): SpeechPart[] =>
    splitIntoAudioChunks(normalizeTextForSpeech(text, lang)).map((part) => ({ text: part, pointIndex }));
  return [
    ...say(
      isVi
        ? `Bản tin từ ${sourceName}. ${title}. Tóm tắt cốt lõi gồm có:`
        : `Report from ${sourceName}. ${title}. Here are the key technical takeaways:`,
      -1
    ),
    ...points.flatMap((point, i) => say(`${isVi ? `Điểm thứ ${['nhất', 'hai', 'ba'][i] ?? i + 1}` : `Key point ${i + 1}`}: ${point}`, i)),
    ...say(isVi ? 'Hết phần tóm tắt.' : 'End of technical summary.', null),
  ];
}
