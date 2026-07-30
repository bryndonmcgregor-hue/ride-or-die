import { useState, type FormEvent } from 'react'
import { Mail, ShieldCheck, X, Zap } from 'lucide-react'
import { sendMagicLink } from '../hooks/useAuth'

export function AuthModal({
  open,
  onClose,
  onSent,
}: {
  open: boolean
  onClose: () => void
  onSent: (message: string) => void
}) {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await sendMagicLink(email.trim())
      setSent(true)
      onSent('Magic link launched. Check your inbox—and maybe spam, the haunted basement of email.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The launch sequence failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" onClick={onClose} aria-label="Close sign in"><X /></button>
        <div className="auth-bolt"><Zap size={28} fill="currentColor" /></div>
        {sent ? (
          <>
            <span className="kicker">CHECK YOUR INBOX</span>
            <h2 id="auth-title">Your boarding pass is en route.</h2>
            <p>Click the link we sent to <strong>{email}</strong>. No password. No security-question archaeology.</p>
            <button className="auth-primary" onClick={onClose}>Got it</button>
          </>
        ) : (
          <>
            <span className="kicker">JOIN THE CHAOS</span>
            <h2 id="auth-title">Save your screams.</h2>
            <p>Sign in to publish reviews, remember your swipes, and defend the back row with your whole chest.</p>
            <form onSubmit={submit}>
              <label>
                Email address
                <span className="auth-input"><Mail size={17} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="rider@example.com" required autoFocus /></span>
              </label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="auth-primary" type="submit" disabled={submitting}>
                {submitting ? 'Sending the launch code…' : 'Email me a magic link'} <Zap size={17} fill="currentColor" />
              </button>
            </form>
            <small><ShieldCheck size={14} /> We never see or store a password.</small>
          </>
        )}
      </section>
    </div>
  )
}
