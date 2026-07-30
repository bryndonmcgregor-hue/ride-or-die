import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { CalendarDays, Check, Star, X, Zap } from 'lucide-react'
import type { Coaster } from '../data/coasters'
import { saveReview } from '../data/interactions'
import { fetchMyReview } from '../data/reviews'

const seats = ['Front row', 'Middle-ish', 'Back row', 'Anywhere but beside Chad']

export function RatingModal({
  coaster,
  user,
  onClose,
  onRequireAuth,
  onSaved,
}: {
  coaster: Coaster
  user: User | null
  onClose: () => void
  onRequireAuth: () => void
  onSaved: (message: string) => void
}) {
  const [rating, setRating] = useState(5)
  const [seat, setSeat] = useState('Front row')
  const [title, setTitle] = useState('')
  const [review, setReview] = useState('')
  const [riddenOn, setRiddenOn] = useState('')
  const [existing, setExisting] = useState(false)
  const [loading, setLoading] = useState(Boolean(user))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    fetchMyReview(coaster.id, user.id)
      .then((saved) => {
        if (!current || !saved) return
        setRating(saved.rating)
        setSeat(saved.seat)
        setTitle(saved.title)
        setReview(saved.text)
        setRiddenOn(saved.riddenOn ?? '')
        setExisting(true)
      })
      .catch(() => current && setError('We could not retrieve your previous hot take.'))
      .finally(() => current && setLoading(false))
    return () => {
      current = false
    }
  }, [coaster.id, user])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!user) {
      onRequireAuth()
      return
    }
    if (review.trim() && review.trim().length < 10) {
      setError('Give us at least 10 characters of glorious detail—or leave the review blank.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await saveReview({
        coasterId: coaster.id,
        rating,
        seat,
        title: title.trim(),
        review: review.trim(),
        riddenOn: riddenOn || null,
      })
      onSaved(existing ? 'Hot take updated. History has been rewritten.' : 'Review published. The coaster community trembles.')
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The database ate that review.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="rating-modal rating-modal-v2" role="dialog" aria-modal="true" aria-labelledby="rating-title">
        <button className="modal-close" onClick={onClose} aria-label="Close review form"><X /></button>
        <div className="modal-photo">
          <img src={coaster.image} alt="" />
          <span>{existing ? 'EDIT YOUR RECEIPT' : 'CONFESS YOUR OPINION'}</span>
          <div className="modal-photo-copy">
            <small>{coaster.park}</small>
            <strong>{coaster.name}</strong>
          </div>
        </div>
        <form onSubmit={submit}>
          <p className="modal-kicker">{existing ? 'WELCOME BACK, CRITIC' : 'YOU SURVIVED'}</p>
          <h2 id="rating-title">{existing ? 'Still stand by it?' : `How was ${coaster.name}?`}</h2>
          <p>Be honest. The coaster cannot read. Yet.</p>

          {loading ? (
            <div className="form-loading"><span /> Checking your ride history…</div>
          ) : (
            <>
              <fieldset className="stars">
                <legend>Your rating <strong>{rating}.0</strong></legend>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" className={star <= rating ? 'filled' : ''} onClick={() => setRating(star)} aria-label={`${star} stars`}>
                    <Star fill="currentColor" />
                  </button>
                ))}
              </fieldset>
              <div className="rating-verdict" aria-live="polite">
                {rating === 5 ? 'Life-changing. Cancel the return flight.' : rating === 4 ? 'Excellent. Minor organ relocation.' : rating === 3 ? 'Fun, but your neck has notes.' : rating === 2 ? 'A queue with a brief incident.' : 'You would like to speak to the engineer.'}
              </div>
              <fieldset className="seat-choice">
                <legend>Where did you plant yourself?</legend>
                <div>{seats.map((option) => <button key={option} type="button" className={seat === option ? 'selected' : ''} onClick={() => setSeat(option)}>{seat === option && <Check size={12} />} {option}</button>)}</div>
              </fieldset>
              <label className="date-field">
                When did you ride? <small>Optional</small>
                <span><CalendarDays size={16} /><input type="date" value={riddenOn} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setRiddenOn(event.target.value)} /></span>
              </label>
              <label className="review-field">
                Headline <small>Optional</small>
                <input maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Front row supremacy confirmed" />
              </label>
              <label className="review-field">
                Your extremely important review <small>{review.length}/1000</small>
                <textarea maxLength={1000} value={review} onChange={(event) => setReview(event.target.value)} placeholder="It rearranged my organs in a fun way..." />
              </label>
              {error && <p className="form-error" role="alert">{error}</p>}
              {!user && <p className="signin-note">You can compose freely. We’ll ask you to sign in only when you publish.</p>}
              <button className="submit-review" type="submit" disabled={submitting}>
                {submitting ? 'Securing the restraint…' : user ? existing ? 'Update my take' : 'Publish my hot take' : 'Sign in & publish'}
                <Zap size={18} fill="currentColor" />
              </button>
            </>
          )}
        </form>
      </section>
    </div>
  )
}
