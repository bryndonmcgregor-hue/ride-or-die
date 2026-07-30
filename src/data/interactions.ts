import type { SwipeChoice } from '../lib/database.types'
import { supabase } from '../lib/supabase'

async function requireUser() {
  if (!supabase) throw new Error('Supabase is not configured')
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) throw new Error('Sign in to save this hot take')
  return data.user
}

export async function saveReview(input: {
  coasterId: string
  rating: number
  seat: string
  title: string
  review: string
  riddenOn: string | null
}) {
  const user = await requireUser()
  const { error } = await supabase!.from('reviews').upsert(
    {
      user_id: user.id,
      coaster_id: input.coasterId,
      rating: input.rating,
      preferred_seat: input.seat,
      review_title: input.title || null,
      review_text: input.review || null,
      ridden_on: input.riddenOn,
      status: 'published',
    },
    { onConflict: 'user_id,coaster_id' },
  )
  if (error) throw error
}

export async function deleteReview(reviewId: string) {
  await requireUser()
  const { error } = await supabase!.from('reviews').delete().eq('id', reviewId)
  if (error) throw error
}

export async function saveSwipe(coasterId: string, choice: SwipeChoice) {
  const user = await requireUser()
  const { error } = await supabase!.from('swipes').upsert(
    { user_id: user.id, coaster_id: coasterId, choice },
    { onConflict: 'user_id,coaster_id' },
  )
  if (error) throw error
}
