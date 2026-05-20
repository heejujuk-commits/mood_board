/** 디자인 탭 통합 검색 — 쇼핑몰·브랜드 Pinterest 키워드 */
export interface CommerceRefTerm {
  id: string;
  label: string;
  /** Pinterest 검색에 붙는 영문 포커스 구문 */
  focus: string;
}

export const COMMERCE_PINTEREST_REFS: CommerceRefTerm[] = [
  { id: '29cm', label: '29CM', focus: '29cm korean fashion ecommerce editorial' },
  { id: 'musinsa', label: 'Musinsa', focus: 'musinsa fashion shopping editorial design' },
  { id: 'wconcept', label: 'W Concept', focus: 'wconcept korean fashion ecommerce aesthetic' },
  {
    id: 'korean-ecommerce',
    label: 'Korean ecommerce',
    focus: 'korean ecommerce promotion design layout',
  },
  {
    id: 'shopping-mall',
    label: 'Shopping mall',
    focus: 'shopping mall promotion banner key visual',
  },
  { id: 'kakao', label: 'Kakao', focus: 'kakao commerce promotion design korean' },
  { id: 'naver', label: 'Naver', focus: 'naver shopping promotion design korean' },
  { id: 'toss', label: 'Toss', focus: 'toss app korean fintech promotion design' },
];

export const COMMERCE_REF_LABELS = COMMERCE_PINTEREST_REFS.map((r) => r.label).join(' · ');
