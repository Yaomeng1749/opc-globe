import bundledSnapshot from '@/lib/bundledSnapshot.json';
import { CITY_INDEX } from '@/lib/cityIndex';
import { HotspotSnapshot } from '@/lib/types';

export const CITY_LOCATIONS = CITY_INDEX.map((city) => ({
  city: city.city,
  slug: city.slug,
  lat: city.lat,
  lng: city.lng,
  country: city.country,
}));

export const CATEGORIES = [
  { name: 'AI/大模型应用', color: '#38e2d4', weight: 0.32 },
  { name: '开发者平台', color: '#8b7dff', weight: 0.24 },
  { name: 'SaaS 工具', color: '#57a9ff', weight: 0.22 },
  { name: '出海增长', color: '#ffad57', weight: 0.12 },
  { name: '创作者工具', color: '#ff6aa2', weight: 0.1 },
] as const;

export function createBundledFallbackSnapshot(): HotspotSnapshot {
  return bundledSnapshot as HotspotSnapshot;
}
