import { CityLocation } from '@/lib/types';

export const CITY_INDEX: CityLocation[] = [
  { city: 'San Francisco', slug: 'san-francisco', lat: 37.7749, lng: -122.4194, country: 'United States', aliases: ['san francisco', 'sf', 'bay area'] },
  { city: 'New York', slug: 'new-york', lat: 40.7128, lng: -74.006, country: 'United States', aliases: ['new york', 'nyc', 'brooklyn'] },
  { city: 'Boston', slug: 'boston', lat: 42.3601, lng: -71.0589, country: 'United States', aliases: ['boston'] },
  { city: 'Austin', slug: 'austin', lat: 30.2672, lng: -97.7431, country: 'United States', aliases: ['austin'] },
  { city: 'Los Angeles', slug: 'los-angeles', lat: 34.0522, lng: -118.2437, country: 'United States', aliases: ['los angeles', 'la'] },
  { city: 'Seattle', slug: 'seattle', lat: 47.6062, lng: -122.3321, country: 'United States', aliases: ['seattle'] },
  { city: 'Toronto', slug: 'toronto', lat: 43.6532, lng: -79.3832, country: 'Canada', aliases: ['toronto'] },
  { city: 'Vancouver', slug: 'vancouver', lat: 49.2827, lng: -123.1207, country: 'Canada', aliases: ['vancouver'] },
  { city: 'London', slug: 'london', lat: 51.5074, lng: -0.1278, country: 'United Kingdom', aliases: ['london'] },
  { city: 'Berlin', slug: 'berlin', lat: 52.52, lng: 13.405, country: 'Germany', aliases: ['berlin'] },
  { city: 'Paris', slug: 'paris', lat: 48.8566, lng: 2.3522, country: 'France', aliases: ['paris'] },
  { city: 'Amsterdam', slug: 'amsterdam', lat: 52.3676, lng: 4.9041, country: 'Netherlands', aliases: ['amsterdam'] },
  { city: 'Stockholm', slug: 'stockholm', lat: 59.3293, lng: 18.0686, country: 'Sweden', aliases: ['stockholm'] },
  { city: 'Zurich', slug: 'zurich', lat: 47.3769, lng: 8.5417, country: 'Switzerland', aliases: ['zurich'] },
  { city: 'Tel Aviv', slug: 'tel-aviv', lat: 32.0853, lng: 34.7818, country: 'Israel', aliases: ['tel aviv', 'tel-aviv'] },
  { city: 'Dubai', slug: 'dubai', lat: 25.2048, lng: 55.2708, country: 'United Arab Emirates', aliases: ['dubai'] },
  { city: 'Bengaluru', slug: 'bengaluru', lat: 12.9716, lng: 77.5946, country: 'India', aliases: ['bengaluru', 'bangalore'] },
  { city: 'Singapore', slug: 'singapore', lat: 1.3521, lng: 103.8198, country: 'Singapore', aliases: ['singapore'] },
  { city: 'Tokyo', slug: 'tokyo', lat: 35.6762, lng: 139.6503, country: 'Japan', aliases: ['tokyo', '東京'] },
  { city: 'Seoul', slug: 'seoul', lat: 37.5665, lng: 126.978, country: 'South Korea', aliases: ['seoul'] },
  { city: 'Hong Kong', slug: 'hong-kong', lat: 22.3193, lng: 114.1694, country: 'Hong Kong', aliases: ['hong kong', 'hk'] },
  { city: 'Taipei', slug: 'taipei', lat: 25.033, lng: 121.5654, country: 'Taiwan', aliases: ['taipei'] },
  { city: 'Beijing', slug: 'beijing', lat: 39.9042, lng: 116.4074, country: 'China', aliases: ['beijing', '北京'] },
  { city: 'Shanghai', slug: 'shanghai', lat: 31.2304, lng: 121.4737, country: 'China', aliases: ['shanghai', '上海'] },
  { city: 'Shenzhen', slug: 'shenzhen', lat: 22.5431, lng: 114.0579, country: 'China', aliases: ['shenzhen', '深圳'] },
  { city: 'Hangzhou', slug: 'hangzhou', lat: 30.2741, lng: 120.1551, country: 'China', aliases: ['hangzhou', '杭州'] },
  { city: 'Sydney', slug: 'sydney', lat: -33.8688, lng: 151.2093, country: 'Australia', aliases: ['sydney'] },
  { city: 'Melbourne', slug: 'melbourne', lat: -37.8136, lng: 144.9631, country: 'Australia', aliases: ['melbourne'] },
];

export function parseCityFromLocation(location: string | null | undefined) {
  if (!location) {
    return null;
  }
  const normalized = location.trim().toLowerCase();
  return (
    CITY_INDEX.find((city) => (city.aliases ?? []).some((alias) => normalized.includes(alias))) ??
    null
  );
}
