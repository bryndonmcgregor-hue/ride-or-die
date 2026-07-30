export type SwipeChoice = 'ride' | 'die' | 'unknown'

export type Database = {
  public: {
    Tables: {
      parks: {
        Row: { id: string; slug: string; name: string; city: string | null; region: string | null; country_code: string }
        Insert: never
        Update: never
        Relationships: []
      }
      coasters: {
        Row: {
          id: string; park_id: string; slug: string; name: string; tagline: string | null
          speed_mph: number | null; drop_feet: number | null; image_url: string | null
          image_alt: string | null; accent_color: string; badge: string | null
          status: 'operating' | 'seasonal' | 'closed' | 'announced'
          source_name: string | null; source_id: string | null; source_rank: number | null
          source_score: number | null; source_url: string | null; source_updated_on: string | null
          manufacturer: string | null
        }
        Insert: never
        Update: never
        Relationships: [{ foreignKeyName: 'coasters_park_id_fkey'; columns: ['park_id']; isOneToOne: false; referencedRelation: 'parks'; referencedColumns: ['id'] }]
      }
      reviews: {
        Row: { id: string; user_id: string; coaster_id: string; rating: number; review_title: string | null; review_text: string | null; preferred_seat: string | null; ridden_on: string | null; status: 'published' | 'hidden' | 'pending'; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; coaster_id: string; rating: number; review_title?: string | null; review_text?: string | null; preferred_seat?: string | null; ridden_on?: string | null; status?: 'published' }
        Update: { rating?: number; review_title?: string | null; review_text?: string | null; preferred_seat?: string | null; ridden_on?: string | null }
        Relationships: [
          { foreignKeyName: 'reviews_coaster_id_fkey'; columns: ['coaster_id']; isOneToOne: false; referencedRelation: 'coasters'; referencedColumns: ['id'] },
          { foreignKeyName: 'reviews_user_profile_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ]
      }
      swipes: {
        Row: { id: string; user_id: string; coaster_id: string; choice: SwipeChoice; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; coaster_id: string; choice: SwipeChoice }
        Update: { choice?: SwipeChoice }
        Relationships: []
      }
    }
    Views: {
      coaster_stats: {
        Row: { coaster_id: string; review_count: number; average_rating: number; ride_count: number; die_count: number }
        Relationships: []
      }
    }
    Functions: Record<string, never>
    Enums: { coaster_status: 'operating' | 'seasonal' | 'closed' | 'announced'; swipe_choice: SwipeChoice; review_status: 'published' | 'hidden' | 'pending' }
    CompositeTypes: Record<string, never>
  }
}
