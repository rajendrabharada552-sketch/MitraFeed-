import { SongInfo } from '../types';

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  defaultQuery: string;
  quickChips: string[];
}

export interface CountrySongResult {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  artworkUrl: string;
  previewUrl: string;
  countryCode: string;
  countryName: string;
  countryFlag: string;
  durationMs: number;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    defaultQuery: 'Hindi Bollywood',
    quickChips: ['Trending', 'Hindi', 'Punjabi', 'Bhojpuri', 'Haryanvi', 'Gujarati', 'Tamil', 'Telugu', 'Marathi', 'Bhajan'],
  },
  {
    code: 'PK',
    name: 'Pakistan',
    flag: '🇵🇰',
    defaultQuery: 'Pakistani hits',
    quickChips: ['Coke Studio', 'Atif Aslam', 'Punjabi', 'Urdu Pop', 'Ghazal', 'Qawwali'],
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    defaultQuery: 'US Top Pop',
    quickChips: ['Pop', 'Hip-Hop', 'R&B', 'Country', 'Lo-Fi', 'Rock'],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    defaultQuery: 'UK Top Hits',
    quickChips: ['UK Pop', 'Drill', 'Indie', 'Electronic', 'Soul'],
  },
  {
    code: 'KR',
    name: 'South Korea',
    flag: '🇰🇷',
    defaultQuery: 'K-Pop hits',
    quickChips: ['K-Pop', 'BTS', 'K-Drama OST', 'Ballad', 'K-Hip-Hop'],
  },
  {
    code: 'JP',
    name: 'Japan',
    flag: '🇯🇵',
    defaultQuery: 'J-Pop',
    quickChips: ['J-Pop', 'Anime OST', 'City Pop', 'Lo-Fi Japan', 'J-Rock'],
  },
  {
    code: 'AE',
    name: 'UAE / Dubai',
    flag: '🇦🇪',
    defaultQuery: 'Arabic hits',
    quickChips: ['Arabic Pop', 'Khaleeji', 'Oud Chill', 'Hindi Dubai', 'Remix'],
  },
  {
    code: 'BD',
    name: 'Bangladesh',
    flag: '🇧🇩',
    defaultQuery: 'Bangla songs',
    quickChips: ['Bangla Pop', 'Rabindra', 'Folk', 'Rock', 'Romantic'],
  },
  {
    code: 'NP',
    name: 'Nepal',
    flag: '🇳🇵',
    defaultQuery: 'Nepali songs',
    quickChips: ['Nepali Pop', 'Lok Dohori', 'Acoustic', 'Indie'],
  },
  {
    code: 'LK',
    name: 'Sri Lanka',
    flag: '🇱🇰',
    defaultQuery: 'Sinhala songs',
    quickChips: ['Sinhala Pop', 'Baila', 'Acoustic', 'Tamil'],
  },
  {
    code: 'TR',
    name: 'Turkey',
    flag: '🇹🇷',
    defaultQuery: 'Turkish Pop',
    quickChips: ['Turkish Pop', 'Slow', 'Acoustic', 'Dizi OST'],
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    flag: '🇸🇦',
    defaultQuery: 'Saudi Arabic',
    quickChips: ['Khaleeji', 'Arabic Pop', 'Classic', 'Chill'],
  },
  {
    code: 'EG',
    name: 'Egypt',
    flag: '🇪🇬',
    defaultQuery: 'Egyptian Arabic',
    quickChips: ['Arabic Pop', 'Shaabi', 'Classic', 'Romantic'],
  },
  {
    code: 'BR',
    name: 'Brazil',
    flag: '🇧🇷',
    defaultQuery: 'Brazil Top Hits',
    quickChips: ['Funk BR', 'Sertanejo', 'Bossa Nova', 'Pop BR'],
  },
  {
    code: 'ES',
    name: 'Spain',
    flag: '🇪🇸',
    defaultQuery: 'Spanish Pop',
    quickChips: ['Reggaeton', 'Flamenco', 'Latin Pop', 'Chill'],
  },
  {
    code: 'MX',
    name: 'Mexico',
    flag: '🇲🇽',
    defaultQuery: 'Mexico Top Hits',
    quickChips: ['Latin Pop', 'Corridos', 'Mariachi', 'Cumbia'],
  },
  {
    code: 'FR',
    name: 'France',
    flag: '🇫🇷',
    defaultQuery: 'French Pop',
    quickChips: ['French Pop', 'Chanson', 'French Rap', 'Lo-Fi'],
  },
  {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    defaultQuery: 'German Pop',
    quickChips: ['Deutschpop', 'Techno', 'Rap', 'Chill'],
  },
  {
    code: 'IT',
    name: 'Italy',
    flag: '🇮🇹',
    defaultQuery: 'Italian Pop',
    quickChips: ['Italian Pop', 'Classic', 'Summer', 'Indie'],
  },
  {
    code: 'RU',
    name: 'Russia',
    flag: '🇷🇺',
    defaultQuery: 'Russian Pop',
    quickChips: ['Russian Pop', 'Remix', 'Lo-Fi', 'Acoustic'],
  },
  {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    defaultQuery: 'Canadian Pop',
    quickChips: ['Pop', 'Punjabi Canada', 'R&B', 'Hip-Hop'],
  },
  {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    defaultQuery: 'Australia Top Hits',
    quickChips: ['Aussie Pop', 'Indie', 'Electronic', 'Acoustic'],
  },
  {
    code: 'NG',
    name: 'Nigeria',
    flag: '🇳🇬',
    defaultQuery: 'Afrobeats',
    quickChips: ['Afrobeats', 'Afro-Pop', 'Amapiano', 'Gospel'],
  },
  {
    code: 'ZA',
    name: 'South Africa',
    flag: '🇿🇦',
    defaultQuery: 'Amapiano',
    quickChips: ['Amapiano', 'Afro House', 'Pop', 'Chill'],
  },
  {
    code: 'ID',
    name: 'Indonesia',
    flag: '🇮🇩',
    defaultQuery: 'Indonesian Pop',
    quickChips: ['Indo Pop', 'Dangdut', 'Acoustic', 'Indie'],
  },
  {
    code: 'TH',
    name: 'Thailand',
    flag: '🇹🇭',
    defaultQuery: 'T-Pop',
    quickChips: ['T-Pop', 'OST', 'Chill', 'Acoustic'],
  },
  {
    code: 'PH',
    name: 'Philippines',
    flag: '🇵🇭',
    defaultQuery: 'OPM hits',
    quickChips: ['OPM', 'Acoustic', 'Pop', 'Hugot'],
  },
  {
    code: 'VN',
    name: 'Vietnam',
    flag: '🇻🇳',
    defaultQuery: 'V-Pop',
    quickChips: ['V-Pop', 'Ballad', 'Remix', 'Lo-Fi'],
  },
  {
    code: 'MY',
    name: 'Malaysia',
    flag: '🇲🇾',
    defaultQuery: 'Malay Pop',
    quickChips: ['Malay Pop', 'Tamil', 'Mandopop', 'Chill'],
  },
  {
    code: 'CO',
    name: 'Colombia',
    flag: '🇨🇴',
    defaultQuery: 'Colombia Reggaeton',
    quickChips: ['Reggaeton', 'Vallenato', 'Latin Pop', 'Salsa'],
  },
  {
    code: 'AR',
    name: 'Argentina',
    flag: '🇦🇷',
    defaultQuery: 'Argentina Pop',
    quickChips: ['Latin Pop', 'Cumbia', 'Rock', 'Tango'],
  },
  {
    code: 'MA',
    name: 'Morocco',
    flag: '🇲🇦',
    defaultQuery: 'Moroccan Rai',
    quickChips: ['Rai', 'Arabic Pop', 'Gnawa', 'Remix'],
  },
];

export function getCountryByCode(code?: string): CountryOption {
  const upper = (code || 'IN').toUpperCase();
  return COUNTRY_OPTIONS.find((c) => c.code === upper) || COUNTRY_OPTIONS[0];
}

export function countrySongToSongInfo(item: CountrySongResult): SongInfo {
  return {
    title: item.title,
    artist: `${item.countryFlag} ${item.artist}`,
    countryCode: item.countryCode,
    countryName: item.countryName,
    artworkUrl: item.artworkUrl,
    previewUrl: item.previewUrl,
    customAudioUrl: item.previewUrl,
    isCustom: false,
  };
}

interface ItunesTrackRaw {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  primaryGenreName?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
}

/**
 * Searches real songs for any country using the public iTunes Search API (no API key needed).
 * Returns playable 30-second HTTPS previews + artwork + metadata.
 */
export async function searchSongsByCountry(
  countryCode: string,
  query: string,
  limit = 20,
  signal?: AbortSignal
): Promise<CountrySongResult[]> {
  const country = getCountryByCode(countryCode);
  const cleanTerm = query.trim() || country.defaultQuery;
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    cleanTerm
  )}&country=${encodeURIComponent(country.code)}&media=music&entity=song&limit=${Math.min(
    Math.max(1, limit),
    30
  )}`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Could not fetch songs (${res.status})`);
  }
  const data = (await res.json()) as { results?: ItunesTrackRaw[] };
  const rows = Array.isArray(data.results) ? data.results : [];

  return rows
    .filter((row) => row.trackName && row.artistName && typeof row.previewUrl === 'string' && row.previewUrl.startsWith('https://'))
    .map((row, idx) => {
      const art =
        (row.artworkUrl100 && row.artworkUrl100.startsWith('https://') ? row.artworkUrl100 : '') ||
        (row.artworkUrl60 && row.artworkUrl60.startsWith('https://') ? row.artworkUrl60 : '');
      return {
        id: `${country.code}-${row.trackId ?? idx}`,
        title: row.trackName!.slice(0, 64),
        artist: row.artistName!.slice(0, 48),
        album: (row.collectionName || '').slice(0, 48),
        genre: (row.primaryGenreName || 'Music').slice(0, 24),
        artworkUrl: art,
        previewUrl: row.previewUrl!,
        countryCode: country.code,
        countryName: country.name,
        countryFlag: country.flag,
        durationMs: Number(row.trackTimeMillis) || 30000,
      };
    });
}
