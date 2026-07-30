import { supabase } from '../lib/supabase'

export type Review = {
  id: string
  userId: string
  coasterId: string
  rating: number
  title: string
  text: string
  seat: string
  riddenOn: string | null
  createdAt: string
  updatedAt: string
  author: {
    displayName: string
    username: string | null
    avatarUrl: string | null
  }
}

type ReviewRow = {
  id: string
  user_id: string
  coaster_id: string
  rating: number
  review_title: string | null
  review_text: string | null
  preferred_seat: string | null
  ridden_on: string | null
  created_at: string
  updated_at: string
  profiles:
    | { display_name: string | null; username: string | null; avatar_url: string | null }
    | Array<{ display_name: string | null; username: string | null; avatar_url: string | null }>
    | null
}

function mapReview(row: ReviewRow): Review {
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
  return {
    id: row.id,
    userId: row.user_id,
    coasterId: row.coaster_id,
    rating: Number(row.rating),
    title: row.review_title ?? '',
    text: row.review_text ?? '',
    seat: row.preferred_seat ?? 'Seat classified',
    riddenOn: row.ridden_on,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: {
      displayName: profile?.display_name || profile?.username || 'Anonymous Screamer',
      username: profile?.username ?? null,
      avatarUrl: profile?.avatar_url ?? null,
    },
  }
}

const reviewSelection =
  'id,user_id,coaster_id,rating,review_title,review_text,preferred_seat,ridden_on,created_at,updated_at,profiles!reviews_user_profile_fkey(display_name,username,avatar_url)'

export async function fetchReviews(coasterId: string): Promise<Review[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('reviews')
    .select(reviewSelection)
    .eq('coaster_id', coasterId)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return (data as unknown as ReviewRow[]).map(mapReview)
}

export async function fetchMyReview(coasterId: string, userId: string): Promise<Review | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('reviews')
    .select(reviewSelection)
    .eq('coaster_id', coasterId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data ? mapReview(data as unknown as ReviewRow) : null
}

export async function fetchRecentReviews(): Promise<Review[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('reviews')
    .select(reviewSelection)
    .eq('status', 'published')
    .not('review_text', 'is', null)
    .order('created_at', { ascending: false })
    .limit(6)
  if (error) throw error
  return (data as unknown as ReviewRow[]).map(mapReview)
}
