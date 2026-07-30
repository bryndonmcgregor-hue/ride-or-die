import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Flame,
  Heart,
  Home,
  LogOut,
  MapPin,
  Medal,
  MessageCircle,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  UserRound,
  X,
  Zap,
} from 'lucide-react'
import { demoCoasters, fetchCoasters } from './data/coasters'
import type { Coaster } from './data/coasters'
import { saveSwipe } from './data/interactions'
import type { SwipeChoice } from './lib/database.types'
import { isSupabaseConfigured } from './lib/supabase'
import { AuthModal } from './components/AuthModal'
import { RatingModal } from './components/RatingModal'
import { ReviewsModal } from './components/ReviewsModal'
import { signOut, useAuth, userDisplayName } from './hooks/useAuth'
import './App.css'
import './retro.css'

function SwipeDeck({ coasters, onSwipe }: { coasters: Coaster[]; onSwipe: (coasterId: string, choice: SwipeChoice) => void }) {
  const [index, setIndex] = useState(0)
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false })
  const [start, setStart] = useState({ x: 0, y: 0 })
  const [leaving, setLeaving] = useState<SwipeChoice | null>(null)
  const [choices, setChoices] = useState<SwipeChoice[]>([])
  const coaster = coasters[index]

  const decide = (choice: SwipeChoice) => {
    if (!coaster || leaving) return
    onSwipe(coaster.id, choice)
    setLeaving(choice)
    window.setTimeout(() => {
      setChoices((current) => [...current, choice])
      setIndex((current) => current + 1)
      setDrag({ x: 0, y: 0, active: false })
      setLeaving(null)
    }, 280)
  }

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') decide('die')
      if (event.key === 'ArrowRight') decide('ride')
      if (event.key === 'ArrowUp') decide('unknown')
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  })

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (leaving) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setStart({ x: event.clientX, y: event.clientY })
    setDrag({ x: 0, y: 0, active: true })
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.active) return
    setDrag({ x: event.clientX - start.x, y: Math.min(event.clientY - start.y, 30), active: true })
  }

  const onPointerUp = () => {
    if (!drag.active) return
    if (drag.y < -80 && Math.abs(drag.y) > Math.abs(drag.x) * 0.7) decide('unknown')
    else if (drag.x > 90) decide('ride')
    else if (drag.x < -90) decide('die')
    else setDrag({ x: 0, y: 0, active: false })
  }

  const reset = () => {
    setIndex(0)
    setChoices([])
    setLeaving(null)
    setDrag({ x: 0, y: 0, active: false })
  }

  const previewChoice = drag.y < -45 && Math.abs(drag.y) > Math.abs(drag.x) * 0.7
    ? 'unknown'
    : drag.x > 45 ? 'ride' : drag.x < -45 ? 'die' : null

  if (!coaster) {
    const rides = choices.filter((choice) => choice === 'ride').length
    const dies = choices.filter((choice) => choice === 'die').length
    const unknowns = choices.filter((choice) => choice === 'unknown').length
    return (
      <section className="swipe-page swipe-finished">
        <div className="finish-icon"><Zap size={34} fill="currentColor" /></div>
        <span className="kicker">DECK DEFEATED</span>
        <h1>Your thumb has spoken.</h1>
        <p>You made several brave decisions based almost entirely on photography.</p>
        <div className="swipe-results">
          <span><Heart fill="currentColor" /> <strong>{rides}</strong> Ride</span>
          <span><X /> <strong>{dies}</strong> Die</span>
          <span><ArrowRight className="up-arrow" /> <strong>{unknowns}</strong> No clue</span>
        </div>
        <button className="reset-deck" onClick={reset}><RotateCcw size={17} /> Judge them again</button>
      </section>
    )
  }

  const transform = `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 22}deg)`

  return (
    <section className="swipe-page">
      <div className="swipe-heading">
        <span className="kicker"><Flame size={15} /> RAPID-FIRE BAD DECISIONS</span>
        <h1>Ride or die?</h1>
        <p>Go with your gut. It has survived worse.</p>
      </div>
      <div className="deck-progress" aria-label={`${index + 1} of ${coasters.length}`}>
        {coasters.map((item, itemIndex) => <span key={item.id} className={itemIndex <= index ? 'active' : ''} />)}
      </div>
      <div className="swipe-stage">
        {coasters[index + 1] && <div className="swipe-card next-card"><img src={coasters[index + 1].image} alt="" /></div>}
        <div
          className={`swipe-card current-card ${drag.active ? 'dragging' : ''} ${leaving ? `leave-${leaving}` : ''}`}
          style={{ transform: leaving ? undefined : transform, '--swipe-accent': coaster.accent } as CSSProperties}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <img src={coaster.image} alt={`${coaster.name} roller coaster`} draggable="false" />
          <div className="swipe-card-shade" />
          <div className={`swipe-stamp ride-stamp ${previewChoice === 'ride' ? 'show' : ''}`}>RIDE</div>
          <div className={`swipe-stamp die-stamp ${previewChoice === 'die' ? 'show' : ''}`}>DIE</div>
          <div className={`swipe-stamp unknown-stamp ${previewChoice === 'unknown' ? 'show' : ''}`}>NO CLUE</div>
          <span className="swipe-badge">{coaster.badge}</span>
          <div className="swipe-card-copy">
            <div className="swipe-score"><Star size={14} fill="currentColor" /> {coaster.rating} <small>community score</small></div>
            <h2>{coaster.name}</h2>
            <p><MapPin size={14} /> {coaster.park} · {coaster.location}</p>
            <div className="swipe-stats"><span><small>SPEED</small>{coaster.speed}</span><span><small>DROP</small>{coaster.drop}</span></div>
          </div>
        </div>
      </div>
      <div className="swipe-actions">
        <button className="die-action" onClick={() => decide('die')} aria-label="Die: swipe left"><X size={28} /><span>Die</span><kbd>←</kbd></button>
        <button className="unknown-action" onClick={() => decide('unknown')} aria-label="Never heard of it: swipe up"><ArrowRight className="up-arrow" size={22} /><span>No clue</span><kbd>↑</kbd></button>
        <button className="ride-action" onClick={() => decide('ride')} aria-label="Ride: swipe right"><Heart size={27} fill="currentColor" /><span>Ride</span><kbd>→</kbd></button>
      </div>
      <p className="swipe-hint"><span>← DIE</span> Drag or use your keys <span>RIDE →</span><br /><span>↑ Never heard of it / not enough info</span></p>
    </section>
  )
}

function App() {
  const { user, loading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState<'discover' | 'rankings' | 'swipe'>('discover')
  const [coasters, setCoasters] = useState<Coaster[]>(demoCoasters)
  const [dataMode, setDataMode] = useState<'demo' | 'loading' | 'live' | 'error'>(isSupabaseConfigured ? 'loading' : 'demo')
  const [query, setQuery] = useState('')
  const [ratingCoaster, setRatingCoaster] = useState<Coaster | null>(null)
  const [reviewsCoaster, setReviewsCoaster] = useState<Coaster | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [reviewRefreshKey, setReviewRefreshKey] = useState(0)
  const [liked, setLiked] = useState<string[]>([demoCoasters[0].id])
  const [toast, setToast] = useState('')

  const loadCoasters = () => {
    if (!isSupabaseConfigured) return
    setDataMode('loading')
    fetchCoasters()
      .then((items) => {
        setCoasters(items.length ? items : demoCoasters)
        setDataMode(items.length ? 'live' : 'demo')
      })
      .catch(() => {
        setCoasters(demoCoasters)
        setDataMode('error')
      })
  }

  useEffect(() => {
    loadCoasters()
  }, [])

  const filtered = useMemo(
    () =>
      coasters.filter((coaster) =>
        `${coaster.name} ${coaster.park} ${coaster.location}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [coasters, query],
  )
  const discoverCoasters = query ? filtered : filtered.slice(0, 9)
  const importedSource = coasters.find((coaster) => coaster.sourceName)

  const toggleLike = (id: string) => {
    setLiked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const openRating = (coaster: Coaster) => {
    setReviewsCoaster(null)
    setRatingCoaster(coaster)
  }

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 4200)
  }

  const handleReviewSaved = (message: string) => {
    showToast(message)
    setReviewRefreshKey((key) => key + 1)
    loadCoasters()
  }

  const handleProfile = async () => {
    if (authLoading) return
    if (!user) {
      setAuthOpen(true)
      return
    }
    try {
      await signOut()
      showToast('Signed out. Your opinions remain safely controversial.')
    } catch {
      showToast('Sign-out got stuck on the brake run.')
    }
  }

  const handleSwipe = (coasterId: string, choice: SwipeChoice) => {
    if (!isSupabaseConfigured) return
    saveSwipe(coasterId, choice).catch((error) => {
      setToast(error instanceof Error ? error.message : 'That swipe escaped the database.')
      window.setTimeout(() => setToast(''), 3000)
    })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setActiveTab('discover')} aria-label="Ride or Die home">
          <span className="brand-mark"><Zap size={19} fill="currentColor" /></span>
          <span>RIDE <i>OR</i> DIE</span>
        </button>
        <nav className="desktop-nav" aria-label="Main navigation">
          <button className={activeTab === 'discover' ? 'active' : ''} onClick={() => setActiveTab('discover')}>Discover</button>
          <button className={activeTab === 'rankings' ? 'active' : ''} onClick={() => setActiveTab('rankings')}>Rankings</button>
          <button className={activeTab === 'swipe' ? 'active' : ''} onClick={() => setActiveTab('swipe')}>Swipe <span className="soon">NEW</span></button>
        </nav>
        <button className={`profile-button ${user ? 'signed-in' : ''}`} onClick={handleProfile}>
          {user ? <LogOut size={17} /> : <UserRound size={18} />}
          <span>{authLoading ? 'Checking…' : user ? `${userDisplayName(user)} · Sign out` : 'Sign in'}</span>
        </button>
        <div className="window-controls" aria-hidden="true"><span>_</span><span>□</span><span>×</span></div>
      </header>
      <div className="retro-menubar" aria-hidden="true">
        <span><u>F</u>ile</span><span><u>E</u>dit</span><span><u>V</u>iew</span><span>F<u>a</u>vorites</span><span><u>H</u>elp</span>
      </div>
      <div className="retro-addressbar">
        <strong>Address</strong>
        <div><span>🎢</span> ride-or-die://world-wide-scream-web</div>
        <button onClick={() => setActiveTab('discover')}>Go!</button>
      </div>
      <div className="retro-ticker" aria-hidden="true">
        <span>★ WELCOME, WEB SURFER ★ BEST VIEWED WITH BOTH HANDS INSIDE THE VEHICLE ★ NO PLUG-INS REQUIRED, JUST QUESTIONABLE COURAGE ★</span>
      </div>

      <main>
        {activeTab === 'discover' ? (
          <>
            <section className="hero-section">
              <div className="window-caption"><span>ride_or_die.exe</span><small>Connected at 56 scream/s</small></div>
              <div className="eyebrow"><Sparkles size={14} /> DEFINITIVE SCIENCE, PROBABLY</div>
              <h1>Find your next<br /><span>bad decision.</span></h1>
              <p>Rate the rides. Roast the restraints. Settle the front-row-versus-back-row debate once and for all.</p>
              <label className="search-box">
                <Search size={21} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search coasters, parks, emotional damage..." />
                <kbd>⌘ K</kbd>
              </label>
              <div className="hero-proof">
                <span><strong>{coasters.reduce((sum, coaster) => sum + Number.parseInt(coaster.ratings, 10), 0)}</strong> questionable opinions</span>
                <span className="proof-dot" />
                <span><strong>{coasters.length}</strong> coasters loaded</span>
                <span className={`data-pill ${dataMode}`}>{dataMode === 'live' ? 'LIVE DATA' : dataMode === 'loading' ? 'CONNECTING' : dataMode === 'error' ? 'DEMO · DB OFFLINE' : 'DEMO DATA'}</span>
              </div>
            </section>

            <section className="content-section">
              {importedSource && (
                <div className="source-banner">
                  <span>🌐 EXTERNAL RANKING CACHE</span>
                  <p>
                    Default order imported from <a href={importedSource.sourceUrl ?? '#'} target="_blank" rel="noreferrer">{importedSource.sourceName}</a>
                    {importedSource.sourceUpdatedOn ? ` · source updated ${importedSource.sourceUpdatedOn}` : ''}. Your Ride or Die reviews remain gloriously independent.
                  </p>
                </div>
              )}
              <div className="section-heading">
                <div>
                  <span className="kicker"><Flame size={15} /> TRENDING THIS WEEK</span>
                  <h2>The scream leaderboard</h2>
                </div>
                <button onClick={() => setActiveTab('rankings')}>See all rankings <ArrowRight size={16} /></button>
              </div>

              <div className="coaster-grid">
                {discoverCoasters.map((coaster) => (
                  <article className="coaster-card" key={coaster.id} style={{ '--accent': coaster.accent } as CSSProperties}>
                    <div className="card-image">
                      <img src={coaster.image} alt={`${coaster.name} roller coaster`} />
                      <div className="image-shade" />
                      <span className="rank-badge">#{coaster.rank}</span>
                      <span className="status-badge">{coaster.badge}</span>
                      <button className={`heart-button ${liked.includes(coaster.id) ? 'liked' : ''}`} onClick={() => toggleLike(coaster.id)} aria-label={`${liked.includes(coaster.id) ? 'Unlike' : 'Like'} ${coaster.name}`}>
                        <Heart size={19} fill={liked.includes(coaster.id) ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <div className="card-body">
                      <div className="card-title-row">
                        <div><h3>{coaster.name}</h3><p>{coaster.park}</p></div>
                        <div className="score">
                          <Star size={15} fill="currentColor" />
                          <strong>{coaster.rating || '—'}</strong>
                          <small>{coaster.ratings} local</small>
                        </div>
                      </div>
                      <p className="location"><MapPin size={14} /> {coaster.location}</p>
                      <p className="tagline">“{coaster.tagline}”</p>
                      <button className="review-link" onClick={() => setReviewsCoaster(coaster)}>
                        <MessageCircle size={14} /> Read {coaster.ratings} rider {coaster.ratings === '1' ? 'receipt' : 'receipts'} <ChevronRight size={14} />
                      </button>
                      <div className="stats">
                        <span><small>{coaster.sourceRank ? 'SOURCE RANK' : 'TOP SPEED'}</small>{coaster.sourceRank ? `#${coaster.sourceRank}` : coaster.speed}</span>
                        <span><small>{coaster.sourceScore != null ? 'SOURCE SCORE' : 'BIG DROP'}</small>{coaster.sourceScore != null ? coaster.sourceScore.toFixed(2) : coaster.drop}</span>
                        <button onClick={() => openRating(coaster)}>I rode this <ChevronRight size={16} /></button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {discoverCoasters.length === 0 && <div className="empty-state"><span>🎢</span><h3>No coaster found.</h3><p>Either it doesn't exist or it has entered witness protection.</p></div>}
            </section>

            <section className="cta-section">
              <div><span className="kicker"><Zap size={15} /> COMING SOON</span><h2>Judge a coaster by its cover.</h2><p>Swipe right for “strap me in.” Swipe left for “I value my neck.” Your hot takes will help shape the rankings.</p></div>
              <div className="swipe-preview"><button aria-label="Try Die swipe" onClick={() => setActiveTab('swipe')}><X /></button><div className="mini-card" onClick={() => setActiveTab('swipe')}><img src="/coaster-sunset.jpg" alt="Roller coaster at sunset" /><span>Would you ride it?</span></div><button aria-label="Try Ride swipe" onClick={() => setActiveTab('swipe')}><Heart fill="currentColor" /></button></div>
            </section>
          </>
        ) : activeTab === 'rankings' ? (
          <section className="rankings-page">
            <span className="kicker"><Medal size={15} /> TOTALLY SERIOUS RANKINGS</span>
            <h1>Global bragging rights.</h1>
            <p>The rides everyone loves, based on thousands of ratings and absolutely no bribery that we can prove.</p>
            {importedSource && (
              <div className="ranking-source">
                <strong>DEFAULT ORDER: {importedSource.sourceName}</strong>
                <span>Imported rankings are the starting grid. Local reviews are shown separately and never impersonate the source score.</span>
              </div>
            )}
            <label className="ranking-search">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a coaster in the giant internet list..." />
            </label>
            <div className="ranking-list">
              {filtered.map((coaster) => (
                <article key={coaster.id}>
                  <strong className="ranking-number">{String(coaster.rank).padStart(3, '0')}</strong>
                  <img src={coaster.image} alt="" />
                  <div><h2>{coaster.name}</h2><p>{coaster.park} · {coaster.location}</p><small>{coaster.manufacturer}</small></div>
                  <span className="ranking-score">
                    <Star size={17} fill="currentColor" />
                    {coaster.sourceScore != null ? coaster.sourceScore.toFixed(2) : coaster.rating || '—'}
                    <small>{coaster.sourceScore != null ? 'source' : `${coaster.ratings} local`}</small>
                  </span>
                  <button onClick={() => openRating(coaster)}>Rate it</button>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <SwipeDeck coasters={coasters} onSwipe={handleSwipe} />
        )}
      </main>

      <footer className="retro-statusbar">
        <span>🟢 Internet zone</span>
        <span>{dataMode === 'live' ? `${coasters.length} objects received` : 'Reconnecting to the scream server…'}</span>
        <span>© 1999–2026 Ride or Die</span>
      </footer>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button className={activeTab === 'discover' ? 'active' : ''} onClick={() => setActiveTab('discover')}><Home /><span>Discover</span></button>
        <button className={activeTab === 'rankings' ? 'active' : ''} onClick={() => setActiveTab('rankings')}><Medal /><span>Rankings</span></button>
        <button className={activeTab === 'swipe' ? 'active' : ''} onClick={() => setActiveTab('swipe')}><Heart /><span>Swipe</span></button>
        <button onClick={handleProfile}>{user ? <LogOut /> : <UserRound />}<span>{user ? 'Sign out' : 'Profile'}</span></button>
      </nav>

      {ratingCoaster && <RatingModal coaster={ratingCoaster} user={user} onClose={() => setRatingCoaster(null)} onRequireAuth={() => setAuthOpen(true)} onSaved={handleReviewSaved} />}
      {reviewsCoaster && <ReviewsModal coaster={reviewsCoaster} refreshKey={reviewRefreshKey} onClose={() => setReviewsCoaster(null)} onRate={() => openRating(reviewsCoaster)} />}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSent={showToast} />

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

export default App
