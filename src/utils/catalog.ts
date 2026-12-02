import { categories, tools } from '../data/tools.js';

export const visibleTools = tools.filter((t) => !t.hidden);

export const popularByCategory: Record<string, string[]> = {
  audio: [
    'audio-cutter',
    'audio-splitter',
    'audio-joiner',
    'bass-booster',
    'vocal-remover',
    'audio-converter',
  ],
  video: [
    'photo-to-video-maker',
    'video-photo-collage-maker',
    'video-cutter',
  ],
  image: [
    'image-compressor',
    'image-resizer',
    'crop-image',
    'photo-collage-maker',
    'qr-code-generator',
    'make-background-transparent',
  ],
  pdf: [
    'merge-pdf',
    'split-pdf',
    'compress-pdf',
    'images-to-pdf',
    'pdf-to-jpg',
    'sign-pdf',
  ],
};

export const popularSet = new Set(Object.values(popularByCategory).flat());

export const recentAddedSlugs = [
  'photo-to-video-maker',
  'video-photo-collage-maker',
  'qr-code-generator',
  'barcode-generator',
  'image-diff',
  'image-color-picker',
];

export const recentSet = new Set(recentAddedSlugs);

export function getToolsBySlugs(slugs: string[]) {
  return slugs
    .map((slug) => visibleTools.find((t) => t.slug === slug))
    .filter((t): t is (typeof visibleTools)[number] => Boolean(t));
}

export function getToolIcon(slug: string, category: string): string {
  if (/collage|grid-maker|passport|border|round-image/.test(slug)) return 'collage';
  if (/cut|split|crop|delete-pages|remove-blank/.test(slug)) return 'scissors';
  if (/merge|join|combine|organizer|rearrange|reorder|pages-per-sheet|extract|add-blank|scan-to-pdf|images-to-pdf/.test(slug)) return 'layers';
  if (/compress|resize/.test(slug)) return 'minimize';
  if (/convert|to-jpg|to-png|to-webp|to-mp3|to-pdf|to-text|rotate|flip|reverse|loop/.test(slug)) return 'refresh';
  if (/qr-code|barcode/.test(slug)) return 'qr';
  if (/color|background/.test(slug)) return 'palette';
  if (/compare|diff/.test(slug)) return 'compare';
  if (/text|meme|watermark|signature|sign|header-footer|page-numbers|edit-pdf|fill-pdf/.test(slug)) return 'type';
  if (/exif|gps|info|resolution|metadata/.test(slug)) return 'shield';
  if (/base64|data-uri|favicon|ico/.test(slug)) return 'code';
  if (/voice-recorder|ringtone/.test(slug)) return 'mic';
  if (/vocal|karaoke|silence|transparent|remove-white|blur|pixelate|black-and-white|invert|sepia/.test(slug)) return 'wand';
  if (/bass|volume|fade|speed|slow|reverb|brighten|photo-editor|mixer/.test(slug)) return 'sliders';
  return category;
}

export function getToolSearchText(tool: (typeof tools)[number]): string {
  const cat = categories.find((c) => c.slug === tool.category);
  const aliases = tool.group
    ? tools
        .filter((t) => t.hidden && t.group === tool.group && t.category === tool.category)
        .map((t) => `${t.title} ${t.slug.replace(/-/g, ' ')}`)
        .join(' ')
    : '';
  return [
    tool.title,
    tool.description,
    tool.intro || '',
    tool.slug.replace(/-/g, ' '),
    cat?.name || '',
    aliases,
  ]
    .join(' ')
    .toLowerCase();
}

const workflowNext: Record<string, string[]> = {
  'photo-to-video-maker': ['video-photo-collage-maker', 'video-cutter', 'photo-collage-maker', 'image-resizer', 'image-compressor', 'audio-cutter'],
  'video-photo-collage-maker': ['photo-to-video-maker', 'video-cutter', 'audio-cutter', 'audio-mixer', 'photo-collage-maker', 'image-resizer'],
  'video-cutter': ['photo-to-video-maker', 'video-photo-collage-maker', 'audio-converter', 'audio-cutter', 'audio-mixer', 'image-compressor'],
  'audio-splitter': ['audio-cutter', 'audio-joiner', 'audio-converter', 'audio-volume-booster', 'silence-remover', 'ringtone-maker'],
  'audio-cutter': ['audio-joiner', 'audio-fade-in-out', 'audio-converter', 'ringtone-maker', 'audio-volume-booster', 'bass-booster'],
  'image-compressor': ['image-resizer', 'image-converter', 'crop-image', 'add-watermark-to-image', 'exif-viewer-remover', 'images-to-pdf'],
  'image-resizer': ['image-compressor', 'crop-image', 'image-converter', 'passport-photo-maker', 'round-image-corners', 'images-to-pdf'],
  'merge-pdf': ['compress-pdf', 'split-pdf', 'rearrange-pdf', 'pdf-page-numbers', 'pdf-watermark', 'sign-pdf'],
  'split-pdf': ['merge-pdf', 'compress-pdf', 'rearrange-pdf', 'pdf-to-jpg', 'extract-images-from-pdf', 'pdf-page-numbers'],
  'compress-pdf': ['merge-pdf', 'split-pdf', 'pdf-to-jpg', 'sign-pdf', 'pdf-watermark', 'pdf-metadata-editor'],
};

export function getRelatedTools(tool: (typeof tools)[number], limit = 6) {
  const picked: (typeof visibleTools)[number][] = [];
  const seen = new Set<string>([tool.slug]);

  const add = (candidate?: (typeof visibleTools)[number]) => {
    if (!candidate || candidate.hidden || seen.has(candidate.slug)) return;
    seen.add(candidate.slug);
    picked.push(candidate);
  };

  for (const s of workflowNext[tool.slug] || []) {
    add(visibleTools.find((t) => t.slug === s));
  }

  for (const t of visibleTools) {
    if (picked.length >= limit) break;
    if (t.category === tool.category && popularSet.has(t.slug)) add(t);
  }

  for (const t of visibleTools) {
    if (picked.length >= limit) break;
    if (t.category === tool.category) add(t);
  }

  for (const t of visibleTools) {
    if (picked.length >= limit) break;
    if (popularSet.has(t.slug)) add(t);
  }

  return picked.slice(0, limit);
}
