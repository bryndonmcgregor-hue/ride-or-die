import { supabase } from '../lib/supabase'

export type Coaster = {
  id: string
  name: string
  park: string
  location: string
  image: string
  accent: string
  rating: number
  ratings: string
  rank: number
  speed: string
  drop: string
  tagline: string
  badge: string
  manufacturer: string
  sourceName: string | null
  sourceRank: number | null
  sourceScore: number | null
  sourceUrl: string | null
  sourceUpdatedOn: string | null
}

export const demoCoasters: Coaster[] = [
  { id: '20000000-0000-4000-8000-000000000001', name: 'Midnight Menace', park: 'After Dark Adventure Park', location: 'Somewhere Questionable, USA', image: '/coaster-night.jpg', accent: '#9b7cff', rating: 4.9, ratings: '12.8k', rank: 1, speed: '93 mph', drop: '240 ft', tagline: 'Like therapy, but faster and with worse hair.', badge: 'CURRENTLY UNHINGED', manufacturer: 'Probably somebody licensed', sourceName: null, sourceRank: null, sourceScore: null, sourceUrl: null, sourceUpdatedOn: null },
  { id: '20000000-0000-4000-8000-000000000002', name: 'Wildfire', park: 'Silver Dollar City', location: 'Branson, Missouri', image: '/coaster-sunset.jpg', accent: '#ff8a4c', rating: 4.8, ratings: '9.4k', rank: 2, speed: '66 mph', drop: '155 ft', tagline: 'A sunset, five inversions, and one lost phone.', badge: 'HAIR TIE EATER', manufacturer: 'Steel and optimism', sourceName: null, sourceRank: null, sourceScore: null, sourceUrl: null, sourceUpdatedOn: null },
  { id: '20000000-0000-4000-8000-000000000003', name: 'Neon Nonsense', park: 'Mtatsminda Park', location: 'Tbilisi, Georgia', image: '/coaster-neon.jpg', accent: '#ff4f72', rating: 4.7, ratings: '7.1k', rank: 3, speed: '72 mph', drop: '180 ft', tagline: 'Glows red. Makes adults scream. Zero notes.', badge: 'NIGHT MODE ICON', manufacturer: 'Unknown cyber-engineers', sourceName: null, sourceRank: null, sourceScore: null, sourceUrl: null, sourceUpdatedOn: null },
]

export async function fetchCoasters(): Promise<Coaster[]> {
  if (!supabase) return demoCoasters

  const [{ data: rows, error }, { data: stats, error: statsError }] = await Promise.all([
    supabase.from('coasters').select('id,name,tagline,speed_mph,drop_feet,image_url,accent_color,badge,manufacturer,source_name,source_rank,source_score,source_url,source_updated_on,parks(name,city,region,country_code)').in('status', ['operating', 'seasonal']),
    supabase.from('coaster_stats').select('*'),
  ])

  if (error) throw error
  if (statsError) throw statsError

  type StatsRow = { coaster_id: string; average_rating: number; review_count: number }
  type ParkRow = { name: string; city: string | null; region: string | null; country_code: string }
  type CoasterRow = { id: string; name: string; tagline: string | null; speed_mph: number | null; drop_feet: number | null; image_url: string | null; accent_color: string; badge: string | null; manufacturer: string | null; source_name: string | null; source_rank: number | null; source_score: number | null; source_url: string | null; source_updated_on: string | null; parks: ParkRow | ParkRow[] | null }
  const statsByCoaster = new Map((stats as StatsRow[]).map((item) => [item.coaster_id, item]))
  return (rows as CoasterRow[])
    .map((row) => {
      const park = Array.isArray(row.parks) ? row.parks[0] : row.parks
      const coasterStats = statsByCoaster.get(row.id)
      return {
        id: row.id,
        name: row.name,
        park: park?.name ?? 'Unknown park',
        location: [park?.city, park?.region ?? park?.country_code].filter(Boolean).join(', '),
        image: row.image_url ?? '/coaster-night.jpg',
        accent: row.accent_color,
        rating: Number(coasterStats?.average_rating ?? 0),
        ratings: String(coasterStats?.review_count ?? 0),
        rank: 0,
        speed: row.speed_mph == null ? 'Unknown' : `${Number(row.speed_mph)} mph`,
        drop: row.drop_feet == null ? 'Unknown' : `${Number(row.drop_feet)} ft`,
        tagline: row.tagline ?? 'The riders are still processing it.',
        badge: row.badge ?? 'UNDER INVESTIGATION',
        manufacturer: row.manufacturer ?? 'Manufacturer classified',
        sourceName: row.source_name,
        sourceRank: row.source_rank,
        sourceScore: row.source_score == null ? null : Number(row.source_score),
        sourceUrl: row.source_url,
        sourceUpdatedOn: row.source_updated_on,
      }
    })
    .sort((a, b) => {
      if (a.sourceRank != null && b.sourceRank != null) return a.sourceRank - b.sourceRank
      if (a.sourceRank != null) return -1
      if (b.sourceRank != null) return 1
      return b.rating - a.rating
    })
    .map((coaster, position) => ({ ...coaster, rank: coaster.sourceRank ?? position + 1 }))
}
