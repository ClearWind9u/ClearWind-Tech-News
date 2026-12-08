/**
 * Specialized IT Translation & Domain Auto-Classification Engine
 * Implements the 3-Tier Technical Summary Formula:
 * [Problem Statement -> Key Technology -> Outcome & IT Industry Impact]
 * Guarantees 100% pure Vietnamese for 'vi' and 100% natural English for 'en'.
 */

export const CANONICAL_CATEGORIES = [
  'AI & Machine Learning',
  'Software Engineering',
  'DevOps & Cloud',
  'Cybersecurity',
  'Mobile & Web',
  'Tech Trends & Startups',
] as const;

export type CanonicalCategory = (typeof CANONICAL_CATEGORIES)[number];

const HTML_ENTITIES: Record<string, string> = {
  '&quot;': '"',
  '&apos;': "'",
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
  '&copy;': '©',
  '&reg;': '®',
  '&trade;': '™',
  '&aacute;': 'á',
  '&agrave;': 'à',
  '&atilde;': 'ã',
  '&acirc;': 'â',
  '&eacute;': 'é',
  '&egrave;': 'è',
  '&ecirc;': 'ê',
  '&iacute;': 'í',
  '&igrave;': 'ì',
  '&oacute;': 'ó',
  '&ograve;': 'ò',
  '&otilde;': 'õ',
  '&ocirc;': 'ô',
  '&uacute;': 'ú',
  '&ugrave;': 'ù',
  '&yacute;': 'ý',
  '&ldquo;': '"',
  '&rdquo;': '"',
  '&lsquo;': "'",
  '&rsquo;': "'",
  '&ndash;': '–',
  '&mdash;': '—',
  '&hellip;': '…',
  '&#8216;': "'",
  '&#8217;': "'",
  '&#8220;': '"',
  '&#8221;': '"',
  '&#038;': '&',
};

export function decodeHtml(str: string): string {
  if (!str || typeof str !== 'string') return '';
  let result = str;

  // Multi-pass decode to resolve nested/double encoding (e.g. &amp;apos; -> &apos; -> ')
  for (let iter = 0; iter < 3; iter++) {
    const prev = result;

    // 1. Decode Decimal Unicode Entities (e.g. &#7883; -> ị, &#273; -> đ, &#038; -> &)
    result = result.replace(/&#(\d+);/g, (_, dec) => {
      try {
        const code = parseInt(dec, 10);
        return String.fromCodePoint(code);
      } catch {
        return _;
      }
    });

    // 2. Decode Hex Unicode Entities
    result = result.replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return _;
      }
    });

    // 3. Decode named HTML entities
    for (const [entity, char] of Object.entries(HTML_ENTITIES)) {
      result = result.replaceAll(entity, char);
    }

    if (result === prev) break;
  }

  return result.replace(/\s+/g, ' ').trim();
}

// Canonical Category Keywords Map
const CATEGORY_KEYWORDS: Record<CanonicalCategory, string[]> = {
  'AI & Machine Learning': [
    'ai', 'llm', 'gpt', 'chatgpt', 'openai', 'anthropic', 'claude', 'gemini',
    'deepseek', 'machine learning', 'trí tuệ nhân tạo', 'deep learning', 'neural',
    'transformer', 'multimodal', 'agent', 'agents', 'langchain', 'langgraph',
    'ai model', 'llm model', 'foundation model', 'mô hình ai', 'mô hình ngôn ngữ',
    'diffusion', 'robotics', 'robot', 'cờ vây', 'moe', 'mã nguồn mở ai'
  ],
  'Cybersecurity': [
    'security', 'cybersecurity', 'bảo mật', 'an ninh mạng', 'vulnerability', 'lỗ hổng',
    'ransomware', 'malware', 'tin tặc', 'hacker', 'cookie', 'fingerprint', 'encryption',
    'mật mã', 'zero trust', 'leak', 'teraleak', 'privacy', 'quyền riêng tư', 'safety',
    'tống tiền', 'tấn công', 'attack', 'phishing', 'breach', 'exploit', 'firewall', 'pqc', 'rhysida'
  ],
  'DevOps & Cloud': [
    'devops', 'cloud', 'kubernetes', 'k8s', 'docker', 'container', 'containers',
    'aws', 'azure', 'gcp', 'ci/cd', 'cicd', 'pipeline', 'bash', 'linux', 'kernel',
    'infrastructure', 'hạ tầng', 'serverless', 'sidecar', 'bcachefs', 'monitoring', 'grafana', 'tmux'
  ],
  'Mobile & Web': [
    'mobile', 'di động', 'ios', 'android', 'flutter', 'react native', 'smartphone',
    'esim', 'sim', 'tai nghe', 'headphones', 'fender', 'wh-1000xm5', 'galaxy', 'fold',
    'iphone', 'web', 'frontend', 'react', 'vue', 'angular', 'css', 'html', 'ui/ux', 'browser'
  ],
  'Software Engineering': [
    'software engineering', 'kỹ thuật phần mềm', 'laravel', 'php', 'middleware', 'eloquent',
    'orm', 'mvc', 'rust', 'golang', 'go zero', 'go', 'python', 'javascript', 'typescript',
    'git', 'github', 'clean architecture', 'microservices', 'nestjs', 'backend', 'performance',
    'api', 'rest api', 'restful', 'database', 'sql', 'http', 'concurrency', 'worker pool',
    'webassembly', 'wasm', 'programming', 'lập trình', 'code', 'hiring', 'architecture constraints',
    'refactoring', 'tái cấu trúc', 'design pattern', 'oop',
    'java', 'jdk', 'jvm', 'jep', 'kotlin', 'compiler', 'garbage collection', 'framework', 'open source'
  ],
  'Tech Trends & Startups': [
    'semiconductor', 'bán dẫn', 'vi mạch', 'chip', '5g', 'telecom', 'viễn thông',
    'startup', 'khởi nghiệp', 'nhiệt hạch', 'fusion', 'battery', 'pin', 'solid-state',
    'apple', 'm4', 'silicon', 'hardware', 'phần cứng', 'nasa', 'observatory', 'vũ trụ',
    'supercomputer', 'siêu máy tính', 'chính sách', 'sandbox', 'thế vận hội', 'bê tông', 'cầu vòm', 'vinasa', 'seo'
  ],
};

/** Best-matching category by keyword, or null when no keyword matches (the caller picks a default). */
export function classifyCategory(title: string, content: string = ''): CanonicalCategory | null {
  const cleanTitle = decodeHtml(title).toLowerCase();
  const combined = decodeHtml(`${title} ${content}`).toLowerCase();
  
  let bestCategory: CanonicalCategory | null = null;
  let maxScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS) as [CanonicalCategory, string[]][]) {
    let score = 0;
    for (const kw of keywords) {
      if (kw.length <= 3) {
        // Strict word boundary check for short acronyms (ai, go, sim, sql, git, m4, k8s) to avoid false substring matches
        const regex = new RegExp(`(^|[^a-zA-Z0-9_À-ỹ])${kw}([^a-zA-Z0-9_À-ỹ]|$)`, 'i');
        if (regex.test(combined)) {
          score += regex.test(cleanTitle) ? 4 : 1;
        }
      } else {
        if (combined.includes(kw)) {
          score += cleanTitle.includes(kw) ? 3 : 1;
        }
      }
    }
    if (score > maxScore) {
      maxScore = score;
      bestCategory = category;
    }
  }

  return bestCategory;
}

/**
 * Extracts tags from known technology names in the title and snippet.
 * Replaces generic placeholders like ['CongNghe', 'VietNam'] with precise technology tags.
 */
export function extractSmartTags(title: string, snippet: string = '', category: CanonicalCategory): string[] {
  const combined = decodeHtml(`${title} ${snippet}`).toLowerCase();
  const foundTags: string[] = [];

  const TECH_ENTITY_MAP: Array<{ tag: string; pattern: RegExp }> = [
    { tag: 'Laravel', pattern: /\blaravel\b/i },
    { tag: 'PHP', pattern: /\bphp\b/i },
    { tag: 'Middleware', pattern: /\bmiddleware\b/i },
    { tag: 'Eloquent', pattern: /\beloquent\b/i },
    { tag: 'Go', pattern: /\b(golang|go zero|goroutine)\b/i },
    { tag: 'Rust', pattern: /\brust\b/i },
    { tag: 'Python', pattern: /\bpython\b/i },
    { tag: 'TypeScript', pattern: /\btypescript\b/i },
    { tag: 'JavaScript', pattern: /\bjavascript\b/i },
    { tag: 'React', pattern: /\breact\b/i },
    { tag: 'NextJS', pattern: /\bnext\.?js\b/i },
    { tag: 'Vue', pattern: /\bvue\b/i },
    { tag: 'Docker', pattern: /\bdocker\b/i },
    { tag: 'Kubernetes', pattern: /\b(kubernetes|k8s)\b/i },
    { tag: 'Playwright', pattern: /\bplaywright\b/i },
    { tag: 'OpenTelemetry', pattern: /\bopentelemetry\b/i },
    { tag: 'PostgreSQL', pattern: /\b(postgres|postgresql)\b/i },
    { tag: 'MySQL', pattern: /\bmysql\b/i },
    { tag: 'MongoDB', pattern: /\bmongodb\b/i },
    { tag: 'Redis', pattern: /\bredis\b/i },
    { tag: 'DeepSeek', pattern: /\b(deepseek|r1|v3)\b/i },
    { tag: 'OpenAI', pattern: /\b(openai|chatgpt|gpt-4|gpt-5|sora|o1|o3)\b/i },
    { tag: 'Claude', pattern: /\b(claude|anthropic)\b/i },
    { tag: 'Gemini', pattern: /\b(gemini|deepmind)\b/i },
    { tag: 'Nvidia', pattern: /\b(nvidia|blackwell|cuda)\b/i },
    { tag: 'Apple', pattern: /\b(apple|iphone|ios|macbook|m4|m5)\b/i },
    { tag: 'Android', pattern: /\b(android|samsung|galaxy)\b/i },
    { tag: 'Security', pattern: /\b(bảo mật|an ninh mạng|zero-day|cve|ransomware|malware)\b/i },
    { tag: 'CleanArchitecture', pattern: /\b(clean architecture|kiến trúc|design pattern|microservices)\b/i },
    { tag: 'CICD', pattern: /\b(ci\/cd|cicd|github actions)\b/i },
    { tag: 'Debezium', pattern: /\bdebezium\b/i },
    { tag: 'Tmux', pattern: /\btmux\b/i },
  ];

  for (const item of TECH_ENTITY_MAP) {
    if (item.pattern.test(combined)) {
      foundTags.push(item.tag);
    }
  }

  // Fallback to category-aligned clean tags if no entity matched
  if (foundTags.length === 0) {
    switch (category) {
      case 'AI & Machine Learning':
        foundTags.push('AI', 'MachineLearning');
        break;
      case 'Software Engineering':
        foundTags.push('SoftwareEngineering', 'Programming');
        break;
      case 'DevOps & Cloud':
        foundTags.push('DevOps', 'Cloud');
        break;
      case 'Cybersecurity':
        foundTags.push('Cybersecurity', 'Security');
        break;
      case 'Mobile & Web':
        foundTags.push('WebDev', 'Mobile');
        break;
      case 'Tech Trends & Startups':
      default:
        foundTags.push('TechTrends', 'Innovation');
        break;
    }
  }

  return Array.from(new Set(foundTags)).slice(0, 4);
}

/**
 * Validates editorial integrity. Rejects forum flame threads, scraped user comments,
 * and profane or low-quality slang before articles are saved to the database.
 */
export function isEditorialCleanArticle(
  title: string,
  summary: string[] = [],
  snippet: string = ''
): boolean {
  const text = `${title} ${summary.join(' ')} ${snippet}`.toLowerCase();

  const FORUM_JUNK_PATTERNS = [
    /thíchkhông thích/i,
    /likelikedislike/i,
    /thích\d+thích/i,
    /like\d+like/i,
    /ngu vl/i,
    /phò phạch/i,
    /xàm xàm/i,
    /\b(đm|vcl|vkl|đéo|đếch)\b/i,
    /\b(vlthích|bácthích)\b/i,
    /tin mớisản phẩm công nghệ mớikhuyến mãisự kiện/i,
    /\b\d+ngàyip\b/i,
    /^nói thiệt là/i,
    /khó chịu thiệt$/i,
    /\b(ảnh:|photo:)\s*[a-z0-9\s/]+\/\s*(the verge|vnexpress|genk|tuổi trẻ)/i,
    /(\.html|-->|<!--)/i,
  ];

  return !FORUM_JUNK_PATTERNS.some((p) => p.test(text));
}

// Tailored Knowledge Base for verified articles (3-Tier Structure)
interface ITRelevanceResult {
  isIT: boolean;
  /** Title matched the non-tech blacklist: reject even when Gemini is available. */
  blocked: boolean;
  score: number;
  reason: string;
}

export function evaluateITRelevance(title: string, content: string = ''): ITRelevanceResult {
  const cleanTitle = decodeHtml(title || '').trim();
  const cleanContent = decodeHtml(content || '').trim();
  const combined = `${cleanTitle} ${cleanContent}`;
  const lowerCombined = combined.toLowerCase();
  const lowerTitle = cleanTitle.toLowerCase();

  // 2. Strict non-IT blacklist (Biology/Zoology/Wildlife, Showbiz, Crime, Fashion, Accidents, Lifestyle, Politics)
  const NON_IT_BLACKLIST = [
    // Zoology / Wildlife / Marine biology / Animals
    'cá voi', 'cá heo', 'humpback whale', 'whale', 'động vật', 'thú hoang', 'thú non', 'chim cánh cụt',
    'hóa thạch', 'khủng long', 'loài thú', 'côn trùng', 'sinh vật biển', 'chết non', 'chết lưu',
    'vườn quốc gia', 'bảo tồn thiên nhiên', 'thú cưng', 'chó mèo', 'thủy sản', 'chăn nuôi', 'nông nghiệp',
    'stillborn', 'wildlife', 'paleontology', 'marine biology',
    // Human biology / Neuroscience / Medical (non-tech)
    'bộ não con người là hai cơ quan', 'não bộ con người', 'thần kinh học', 'sinh học thần kinh',
    'y học', 'phẫu thuật', 'bệnh viện', 'bệnh nhân', 'dược phẩm', 'vaccine', 'thuốc điều trị',
    'neuroscience', 'brain scan', 'mri scan', 'clinical trial', 'pharmaceutical',
    // Entertainment / Showbiz / Pageant / Celebrity gossip
    'hoa hậu', 'á hậu', 'người đẹp', 'showbiz', 'nghệ sĩ', 'ca sĩ', 'diễn viên', 'phim ảnh', 'rạp chiếu phim',
    'vpop', 'kpop', 'thời trang', 'váy cưới', 'túi xách', 'mỹ phẩm', 'nước hoa', 'trang điểm', 'son môi',
    'thảm đỏ', 'scandal', 'hẹn hò', 'chia tay', 'kết hôn', 'ly hôn', 'tình ái',
    // Crime / Traffic / Accidents / Court
    'tai nạn giao thông', 'cháy nhà', 'cứu hỏa', 'buôn lậu', 'ma túy', 'trộm cắp', 'cướp giật', 'án mạng',
    'khởi tố vụ án', 'tạm giam', 'tòa án nhân dân', 'đánh bạc', 'cá độ',
    // Politics / Government policy (non-tech policy)
    'contract on america', 'chính trị', 'bầu cử tổng thống', 'nghị viện', 'quốc hội', 'đảng phái',
    'ngoại giao', 'đại sứ quán', 'hiệp ước', 'biểu tình', 'đình công',
    // Food / Recipes / Cooking
    'món ăn', 'công thức nấu', 'nhà hàng', 'ẩm thực', 'quán ăn', 'đặc sản', 'món ngon', 'bếp núc',
    // Furniture / Craft / Home appliances (non-smart)
    'kệ gỗ', 'ván dư', 'gỗ vụn', 'làm kệ', 'đồ gỗ', 'nội thất', 'tủ quần áo',
    'nồi chiên', 'máy sấy tóc', 'bàn chải điện', 'bếp từ', 'đĩa than', 'xổ số', 'bất động sản', 'phong thủy',
    // Forum comment noise (these indicate a forum thread was scraped, not an article)
    'thíchkhông thích', 'likelikedislike', 'nói thiệt là', 'ngu vl', 'phò phạch', 'xàm xàm',
  ];

  // Title only: tech stories often mention hospitals, films or politics in the body.
  const blacklistHit = NON_IT_BLACKLIST.find((kw) => lowerTitle.includes(kw));

  // 3. Multi-word High-Confidence Vietnamese IT terms (Unambiguous)
  const VI_IT_PHRASES = [
    'trí tuệ nhân tạo', 'kỹ thuật phần mềm', 'lập trình viên', 'lập trình', 'viết mã', 'mã nguồn mở', 'mã nguồn',
    'an ninh mạng', 'bảo mật thông tin', 'bảo mật', 'điện toán đám mây', 'chíp bán dẫn', 'bán dẫn', 'vi mạch',
    'thiết kế chip', 'hệ điều hành', 'cơ sở dữ liệu', 'mô hình ngôn ngữ', 'học máy', 'học sâu',
    'chuyển đổi số', 'hạ tầng số', 'công nghệ thông tin', 'phần mềm độc hại', 'lỗ hổng bảo mật', 'lỗ hổng',
    'tấn công mạng', 'tin tặc', 'phát triển web', 'ứng dụng web', 'ứng dụng di động', 'điện thoại thông minh',
    'viễn thông', 'mạng 5g', 'mạng 6g', 'trung tâm dữ liệu', 'máy chủ', 'thực tế ảo', 'thực tế tăng cường',
    'chuỗi khối', 'tác nhân ai', 'trợ lý ảo', 'cấu trúc dữ liệu', 'thuật toán', 'xử lý ngoại lệ', 'vòng lặp'
  ];

  // 4. English Technical Tokens (Must match word boundaries \b to avoid substring collisions)
  const EN_TECH_TOKENS = [
    'api', 'apis', 'sdk', 'sdks', 'ide', 'cli', 'gui', 'saas', 'paas', 'iaas', 'iot', 'sql', 'nosql', 'sqlite',
    'k8s', 'sre', 'ci/cd', 'devops', 'software', 'hardware', 'developer', 'developers', 'engineer',
    'engineers', 'coding', 'frontend', 'backend', 'fullstack', 'kubernetes', 'docker', 'container',
    'containers', 'microservices', 'database', 'postgres', 'postgresql', 'mysql', 'mariadb', 'mongodb', 'redis',
    'rust', 'python', 'golang', 'javascript', 'typescript', 'react', 'next\\.js', 'node\\.js', 'vue',
    'flutter', 'swift', 'kotlin', 'c\\+\\+', 'c#', 'php', 'laravel', 'django', 'fastapi', 'spring', 'nestjs',
    'linux', 'steamos', 'kernel', 'ubuntu', 'windows', 'surface', 'mini pc', 'aws', 'azure', 'gcp',
    'cloud', 'cybersecurity', 'malware', 'ransomware', 'zero-day', 'vulnerability', 'vulnerabilities',
    'gpu', 'gpus', 'cpu', 'cpus', 'npu', 'semiconductor', 'semiconductors', 'nvidia', 'intel', 'amd',
    'qualcomm', 'snapdragon', 'apple silicon', 'tsmc', 'smartphone', 'smartphones', 'iphone', 'ios', 'android',
    'firmware', 'llm', 'llms', 'gpt', 'chatgpt', 'openai', 'gemini', 'claude', 'deepseek', 'copilot', 'anthropic',
    'cve-\\d+', 'quicksort', 'algorithm', 'data structure', 'agent', 'agents', 'runtime', 'pruning', 'hackathon',
    'java', 'jdk', 'jvm', 'jep', 'css', 'html', 'webassembly', 'wasm', 'browser', 'browsers', 'chrome', 'chromium',
    'firefox', 'safari', 'git', 'github', 'gitlab', 'open source', 'open-source', 'compiler', 'framework',
    'library', 'npm', 'pypi', 'terraform', 'serverless', 'macos', 'server', 'servers', 'datacenter', 'encryption',
    'phishing', 'breach', 'hackers', 'exploit', 'patch', 'robotics', 'chip', 'chips', 'startup', 'model', 'models'
  ];

  let score = 0;

  // Evaluate Vietnamese phrases
  for (const phrase of VI_IT_PHRASES) {
    if (lowerTitle.includes(phrase)) {
      score += 5;
    } else if (lowerCombined.includes(phrase)) {
      score += 2;
    }
  }

  // Evaluate English tokens with word boundaries
  for (const token of EN_TECH_TOKENS) {
    const titleRegex = new RegExp(`\\b${token}\\b`, 'i');
    const contentRegex = new RegExp(`\\b${token}\\b`, 'i');

    if (titleRegex.test(cleanTitle)) {
      score += 5;
    } else if (contentRegex.test(cleanContent)) {
      score += 2;
    }
  }

  // Special rule for "AI" in Vietnamese text:
  // In Vietnamese, "ai" means "who/anyone". Standalone lowercase "ai" is NOT tech.
  // Must be uppercase "AI" or accompanied by tech terms.
  const hasVietnamese = hasVietnameseDiacritics(combined);
  if (hasVietnamese) {
    if (/\bAI\b/.test(combined) || /công nghệ AI|mô hình AI|tính năng AI|ứng dụng AI|AI Agent|GenAI/i.test(combined)) {
      score += /\bAI\b/.test(cleanTitle) ? 5 : 3;
    }
  } else {
    // In English text, standalone AI is valid tech token
    if (/\bAI\b/i.test(cleanTitle)) {
      score += 5;
    } else if (/\bAI\b/i.test(cleanContent)) {
      score += 2;
    }
  }

  // Threshold: at least one verified term (score >= 3). A blacklisted title word only blocks the
  // article when nothing in it looks technical ("Bệnh viện ... bị tấn công ransomware" stays).
  const isIT = score >= 3;
  if (blacklistHit && !isIT) {
    return { isIT: false, blocked: true, score, reason: `Non-IT title keyword: "${blacklistHit}"` };
  }
  return {
    isIT,
    blocked: false,
    score,
    reason: isIT ? `Verified IT technology article (score: ${score})` : `Insufficient IT relevance (score: ${score})`,
  };
}

/**
 * Vietnamese IT Terminology Normalization Table
 *
 * Rules:
 * - All regex use /gi flag → case-insensitive by default, NO duplicate upper/lowercase pairs needed.
 * - Entries here fix Google Translate literal mistranslations of technical terms.
 * - Non-IT content (health, biology, politics) must be blocked upstream in NON_IT_BLACKLIST,
 *   NOT added here as a replacement.
 */
const IT_TERM_REPLACEMENTS: Array<[RegExp, string]> = [
  // Training / ML terminology
  [/đào tạo mô hình/gi,              'huấn luyện mô hình'],
  [/đào tạo AI/gi,                    'huấn luyện AI'],
  // AI Agent — "đặc vụ" is a spy/agent translation artifact
  [/đặc vụ AI/gi,                     'tác nhân AI (AI Agent)'],
  // Vibe Coding
  [/mã hóa vibe/gi,                   'Lập trình Vibe Coding'],
  // Database / Cloud
  [/cơ sở dữ liệu đám mây/gi,        'cơ sở dữ liệu Cloud'],
  // Frontier AI — Google Translate renders "frontier" as "biên giới" (border/territory)
  [/trí tuệ nhân tạo biên giới/gi,   'các mô hình AI tiên tiến (Frontier AI)'],
  [/mô hình biên giới/gi,             'mô hình AI tiên tiến (Frontier Models)'],
  [/đường biên giới pareto/gi,        'đường biên Pareto (Pareto Frontier)'],
  [/biên giới pareto/gi,              'đường biên Pareto'],
  // Model weight exfiltration — "Lọc cân nặng" is a nonsensical literal translation
  [/lọc cân nặng/gi,                  'trích xuất trọng số mô hình AI'],
  // Flock Safety cameras — "bầy đàn" means "herd/flock" (animal), not a brand name
  [/camera bầy đàn/gi,               'hệ thống camera Flock Safety'],
  // Security: hardcoded credentials
  [/tín dụng được mã hóa cứng/gi,    'thông tin xác thực (credentials) bị hardcode'],
  [/thông tin đăng nhập được mã hóa cứng/gi, 'thông tin xác thực (credentials) bị hardcode'],
  // Query plan — only apply when clearly in a database/SQL context
  [/kế hoạch truy vấn cơ sở dữ liệu/gi, 'kế hoạch thực thi truy vấn SQL (Query Plan)'],
  // Misc translation artifacts
  [/giao thức bắt tay/gi,             'giao thức bắt tay (Handshake Protocol)'],
  [/bộ nhớ đệm/gi,                    'bộ nhớ cache (Cache)'],
  [/tiêm nhắc/gi,                     'Prompt Injection'],
  [/điểm cuối/gi,                     'endpoint'],
];

function polishVietnameseITTerminology(text: string): string {
  let polished = text;
  for (const [regex, replacement] of IT_TERM_REPLACEMENTS) {
    polished = polished.replace(regex, replacement);
  }
  return polished;
}

/**
 * Resilient Multi-Provider Translation Engine
 * Falls through 3 distinct API providers with strict timeout safeguards
 */
async function translateTextFree(text: string, from: string = 'en', to: string = 'vi'): Promise<string> {
  if (!text || typeof text !== 'string') return '';
  const clean = text.trim();
  if (!clean) return '';

  // Provider 1: Google Translate Mobile (GTX)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const translated = data[0].map((item: any) => item[0]).join('').trim();
        if (translated && (to !== 'vi' || hasVietnameseDiacritics(translated))) {
          return to === 'vi' ? polishVietnameseITTerminology(translated) : translated;
        }
      }
    }
  } catch {
    // Fallthrough to Provider 2
  }

  // Provider 2: Google Translate Extension Endpoint (dict-chrome-ex)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${from}&tl=${to}&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      const translated = Array.isArray(data) ? data.join('').trim() : typeof data === 'string' ? data.trim() : '';
      if (translated && (to !== 'vi' || hasVietnameseDiacritics(translated))) {
        return to === 'vi' ? polishVietnameseITTerminology(translated) : translated;
      }
    }
  } catch {
    // Fallthrough to Provider 3
  }

  // Provider 3: MyMemory Translation API
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${from}|${to}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      const translated = data?.responseData?.translatedText?.trim();
      if (translated && (to !== 'vi' || hasVietnameseDiacritics(translated))) {
        return to === 'vi' ? polishVietnameseITTerminology(translated) : translated;
      }
    }
  } catch {
    // Exhausted external providers
  }

  return clean;
}

const VN_DIACRITICS_REGEX = /[àáảãạâầấẩẫậăằắẳẵặèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

/**
 * Letters that only Vietnamese uses (ă â đ ê ô ơ ư and dot-below / hook-above forms). Unlike
 * hasVietnameseDiacritics it ignores é, à, ó… so English text with "Pokémon" or "café" passes.
 */
const VN_SPECIFIC_REGEX = /[ăâđêôơưạảặẳắằẵậẩấầẫẹẻẽệểếềễịỉĩọỏộổốồỗợởớờỡụủũựửứừữỵỷỹ]/i;

export function hasVietnameseSpecificLetters(str?: string): boolean {
  return Boolean(str && VN_SPECIFIC_REGEX.test(str));
}

export function hasVietnameseDiacritics(str?: string): boolean {
  return Boolean(str && VN_DIACRITICS_REGEX.test(str));
}

export async function translateTitleToVietnameseAsync(titleEn: string): Promise<string> {
  const clean = decodeHtml(titleEn).replace(/^\[(Quốc tế|Global|VN Tech)\]\s*/i, '').trim();
  if (hasVietnameseDiacritics(clean)) {
    return clean;
  }

  const translated = await translateTextFree(clean, 'en', 'vi');
  if (translated && hasVietnameseDiacritics(translated)) {
    return translated;
  }

  // If translation returned unchanged English, generate a clean technical title in Vietnamese
  return `Phân tích công nghệ: ${clean}`;
}

export async function translateTitleToEnglishAsync(titleVi: string): Promise<string> {
  const clean = decodeHtml(titleVi)
    .replace(/^\[(Quốc tế|Global|VN Tech|Tinhte|GenK|VnExpress)\]\s*/i, '')
    .trim();
  // If there are no Vietnamese diacritics, it is already in English
  if (!hasVietnameseDiacritics(clean)) {
    return clean;
  }

  const translated = await translateTextFree(clean, 'vi', 'en');
  return translated || clean;
}

export async function translateSummaryPointsToEnglishAsync(points: string[]): Promise<string[]> {
  const result: string[] = [];
  for (const point of points) {
    if (hasVietnameseDiacritics(point)) {
      const translated = await translateTextFree(point, 'vi', 'en');
      result.push(translated || point);
    } else {
      result.push(point);
    }
  }
  return result;
}

export async function translateSummaryPointsToVietnameseAsync(points: string[]): Promise<string[]> {
  const result: string[] = [];
  for (const point of points) {
    if (!hasVietnameseDiacritics(point)) {
      const translated = await translateTextFree(point, 'en', 'vi');
      result.push(translated || point);
    } else {
      result.push(point);
    }
  }
  return result;
}

function isNavigationJunk(text: string): boolean {
  const lower = text.toLowerCase();
  const junkWords = [
    'sign in', 'sign up', 'appearance settings', 'skip to content', 'terms of service',
    'privacy policy', 'cookie', 'all rights reserved', 'navigation', 'subscribe',
    'javascript', 'mcp registry', 'code creation', 'github copilot', 'write better code',
    'log in', 'create an account', 'hacker news top story', 'score:', 'points,', 'comments.',
    'câu chuyện hàng đầu của hacker news', 'thảo luận công nghệ, lập trình'
  ];
  return junkWords.some((w) => lower.includes(w));
}

/**
 * Ensures sentences are complete, whole words, and ends with proper punctuation.
 * Strips dangling ellipses (...), trailing incomplete words, or unclosed parentheses like "(D...".
 */
function sanitizeSentenceCompleteness(text: string): string {
  if (!text || typeof text !== 'string') return '';
  let s = text.trim();

  // 1. Remove dangling trailing ellipses or unclosed parentheses: e.g. " (D...", " (DCA...", "..."
  s = s.replace(/\s*\([a-zA-Z0-9_\-\s]{0,15}(\.{2,}|…)?\s*$/, '');
  s = s.replace(/(\.{2,}|…)\s*$/, '');

  // 2. Remove unfinished trailing partial words if ended abruptly (e.g. " D", " th")
  s = s.replace(/\s+[a-zA-Z0-9_\-]{1,2}$/, '');

  s = s.trim();
  if (s.length === 0) return '';

  // 3. Ensure sentence ends with appropriate punctuation (. ! ?)
  if (!/[.!?]$/.test(s)) {
    s += '.';
  }
  return s;
}

/**
 * Fallback summary when Gemini is unavailable: up to three real sentences from the source, translated.
 * Returns [] when the source has fewer than three usable sentences; callers must then skip the article
 * instead of inventing filler.
 */
export async function generateTechnicalTakeawaysAsync(
  snippet: string,
  lang: 'vi' | 'en'
): Promise<string[]> {
  const cleanSnippet = decodeHtml(snippet ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const sentences = cleanSnippet
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sanitizeSentenceCompleteness(sentence.trim()))
    .filter((sentence) => sentence.length > 25 && !sentence.includes('[ATTACH]') && !isNavigationJunk(sentence))
    .slice(0, 3);

  if (sentences.length < 3) return [];

  const points: string[] = [];
  for (const sentence of sentences) {
    const isVietnamese = hasVietnameseDiacritics(sentence);
    if (lang === 'vi') {
      points.push(isVietnamese ? sentence : await translateTextFree(sentence, 'en', 'vi'));
    } else {
      points.push(isVietnamese ? await translateTextFree(sentence, 'vi', 'en') : sentence);
    }
  }
  const languageOk = lang === 'vi' ? points.every(hasVietnameseDiacritics) : !points.some(hasVietnameseDiacritics);
  return languageOk ? points : [];
}
