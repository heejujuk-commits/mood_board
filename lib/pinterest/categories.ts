import type { RefKind } from './types';

export interface RefCategoryMeta {
  id: RefKind;
  label: string;
  desc: string;
  terms: string[];
}

export const REF_CATEGORIES: RefCategoryMeta[] = [
  {
    id: 'mood',
    label: '감성',
    desc: 'editorial · photography · mood · lifestyle',
    terms: ['editorial', 'photography', 'mood', 'lifestyle', 'aesthetic'],
  },
  {
    id: 'design',
    label: '디자인',
    desc: 'banner · key visual · commerce · typography · trend · AI',
    terms: [
      'banner',
      'key visual',
      'ecommerce',
      'typography',
      'trend',
      'ai visual',
      'promotion design',
    ],
  },
  {
    id: 'object',
    label: '오브젝트',
    desc: 'icon · 3D · clay · glass · graphic element',
    terms: ['icon', '3d object', 'clay', 'glossy', 'glass', 'line icon', 'flat icon'],
  },
];

export const REF_KINDS = REF_CATEGORIES.map((c) => c.id);

export function getCategoryMeta(kind: RefKind): RefCategoryMeta {
  return REF_CATEGORIES.find((c) => c.id === kind) ?? REF_CATEGORIES[0];
}
