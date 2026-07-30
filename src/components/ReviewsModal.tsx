import { useEffect, useMemo, useState } from 'react'
import { Armchair, BarChart3, MessageCircle, Star, X, Zap } from 'lucide-react'
import type { Coaster } from '../data/coasters'
import { fetchReviews, type Review } from '../data/reviews'

function formatDate(date: string) {
  const value = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(...date.split('-').map(Number).map((part, index) => index === 1 ? part - 1 : part) as [number, number, number])
    : new Date(date)
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(value)
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

export function ReviewsModal({
  coaster,
  refreshKey,
  onClose,
  onRate,
}: {
  coaster: Coaster
  refreshKey: number
  onClose: () => void
  onRate: () => void
}) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    setLoading(true)
    fetchReviews(coaster.id)
      .then((items) => current && setReviews(items))
      .catch(() => current && setError('The review train got stuck on the lift hill.'))
      .finally(() => current && setLoading(false))
    return () => {
      current = false
    }
  }, [coaster.id, refreshKey])

  const insights = useMemo(() => {
    const distribution = [5, 4, 3, 2, 1].map((value) => ({
      value,
      count: reviews.filter((review) => review.rating === value).length,
    }))
    const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : coaster.rating
    const seats = reviews.reduce<Record<string, number>>((counts, review) => {
      counts[review.seat] = (counts[review.seat] ?? 0) + 1
      return counts
    }, {})
    const favoriteSeat = Object.entries(seats).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Not enough arguments yet'
    return { distribution, average, favoriteSeat }
  }, [coaster.rating, reviews])

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="reviews-modal" role="dialog" aria-modal="true" aria-labelledby="reviews-title">
        <button className="modal-close" onClick={onClose} aria-label="Close reviews"><X /></button>
        <header className="reviews-hero" style={{ '--review-accent': coaster.accent } as React.CSSProperties}>
          <img src={coaster.image} alt="" />
          <div className="reviews-hero-shade" />
          <div>
            <span className="kicker">RIDER RECEIPTS</span>
            <h2 id="reviews-title">{coaster.name}</h2>
            <p>{coaster.park} · {coaster.location}</p>
          </div>
        </header>
        <div className="reviews-layout">
          <aside className="review-summary">
            <div className="big-rating"><strong>{insights.average.toFixed(1)}</strong><span><Star fill="currentColor" /> Community rating</span><small>{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</small></div>
            <div className="rating-bars">
              {insights.distribution.map((row) => (
                <div key={row.value}><span>{row.value}</span><div><i style={{ width: `${reviews.length ? (row.count / reviews.length) * 100 : 0}%` }} /></div><small>{row.count}</small></div>
              ))}
            </div>
            <div className="seat-consensus"><Armchair size={18} /><span><small>SEAT CONSENSUS</small>{insights.favoriteSeat}</span></div>
            <button className="rate-from-reviews" onClick={onRate}><Zap size={16} fill="currentColor" /> Add your hot take</button>
          </aside>
          <div className="review-feed">
            <div className="review-feed-heading"><div><MessageCircle size={18} /><strong>What riders said</strong></div><span>Newest first</span></div>
            {loading ? (
              <div className="reviews-loading"><span /><span /><span /></div>
            ) : error ? (
              <div className="reviews-empty"><BarChart3 /><h3>Data turbulence.</h3><p>{error}</p></div>
            ) : reviews.length === 0 ? (
              <div className="reviews-empty"><MessageCircle /><h3>Suspiciously quiet in here.</h3><p>Be the first person brave enough to put an opinion on the internet.</p><button onClick={onRate}>Write the first review</button></div>
            ) : (
              reviews.map((review) => (
                <article className="review-card" key={review.id}>
                  <div className="review-author">
                    <span className="review-avatar">{review.author.avatarUrl ? <img src={review.author.avatarUrl} alt="" /> : initials(review.author.displayName)}</span>
                    <div><strong>{review.author.displayName}</strong><small>{formatDate(review.createdAt)}{review.riddenOn ? ` · Rode ${formatDate(review.riddenOn)}` : ''}</small></div>
                    <span className="review-stars"><Star size={13} fill="currentColor" /> {review.rating.toFixed(1)}</span>
                  </div>
                  {review.title && <h3>{review.title}</h3>}
                  {review.text && <p>“{review.text}”</p>}
                  <span className="review-seat"><Armchair size={13} /> Team {review.seat}</span>
                </article>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
