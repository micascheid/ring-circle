'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { upload } from '@vercel/blob/client';
import {
  Camera,
  Check,
  ChevronDown,
  Diamond,
  ExternalLink,
  Heart,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';

const people = ['Oliviah', 'Taylor', 'Olivia', 'Mica', 'Tahna'];
const NOTES_EDITOR = 'Mica';
const ALLOWED_PHOTO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

type Ring = {
  id: string;
  title: string;
  url: string;
  image: string;
  note: string;
  author: string;
  created: number;
};
type Rating = { ring: string; person: string; score: number };
type Comment = {
  id: string;
  ring: string;
  person: string;
  body: string;
  created: number;
};
type Learning = {
  id: string;
  body: string;
  created: number;
  updated: number;
};

export default function Home() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [person, setPerson] = useState('');
  const [data, setData] = useState<{
    rings: Ring[];
    ratings: Rating[];
    comments: Comment[];
    learnings: Learning[];
  }>({ rings: [], ratings: [], comments: [], learnings: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState<Ring | null>(null);
  const [filter, setFilter] = useState('All rings');
  const [sort, setSort] = useState('Newest first');
  const [busy, setBusy] = useState(false);

  const [briefOpen, setBriefOpen] = useState(false);
  const [newLearning, setNewLearning] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState('');

  const canEditNotes = person === NOTES_EDITOR;

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/board');
      if (r.status === 401) {
        setAuthed(false);
        return;
      }
      const j = (await r.json()) as {
        rings: Ring[];
        ratings: Rating[];
        comments: Comment[];
        learnings?: Learning[];
        error?: string;
      };
      if (!r.ok) throw Error(j.error);
      setData({
        rings: j.rings,
        ratings: j.ratings,
        comments: j.comments,
        learnings: j.learnings ?? [],
      });
      setError('');
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = localStorage.getItem('ring-person') || '';
        if (active && people.includes(saved)) {
          setPerson(saved);
        }
        const r = await fetch('/api/auth', { cache: 'no-store' });
        const j = (await r.json()) as { authenticated?: boolean };
        if (active) {
          setAuthed(Boolean(j.authenticated));
        }
      } catch {
        if (active) setAuthed(false);
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authed) return;
    const init = setTimeout(() => {
      void load();
    }, 0);
    const t = setInterval(() => {
      void load();
    }, 15000);
    return () => {
      clearTimeout(init);
      clearInterval(t);
    };
  }, [authed, load]);

  function login(p: string) {
    setPerson(p);
    setEditingId(null);
    setEditingBody('');
    if (p) {
      localStorage.setItem('ring-person', p);
    } else {
      localStorage.removeItem('ring-person');
    }
  }

  async function unlock(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const r = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const j = (await r.json()) as { error?: string };
      if (!r.ok) {
        setAuthError(j.error || 'Incorrect password. Please try again.');
        return;
      }
      setPassword('');
      setLoading(true);
      setAuthed(true);
    } catch {
      setAuthError('Could not verify password. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function lockSite() {
    await fetch('/api/auth', { method: 'DELETE' });
    login('');
    setData({ rings: [], ratings: [], comments: [], learnings: [] });
    setModal(false);
    setDetail(null);
    setBriefOpen(false);
    setAuthed(false);
  }

  async function save(b: object) {
    setBusy(true);
    try {
      const r = await fetch('/api/board', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...b, person }),
      });
      if (r.status === 401) {
        setAuthed(false);
        return false;
      }
      const j = (await r.json()) as { error?: string; url?: string };
      if (!r.ok) throw Error(j.error);
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const avg = (id: string) => {
    const v = data.ratings.filter((r) => r.ring === id);
    return v.length ? v.reduce((a, b) => a + b.score, 0) / v.length : 0;
  };

  let visible = data.rings.filter((r) =>
    filter === 'My picks'
      ? r.author === person
      : filter === 'To rate'
        ? !data.ratings.some((v) => v.ring === r.id && v.person === person)
        : filter === 'Top rated'
          ? avg(r.id) >= 4
          : true
  );
  if (sort === 'Highest rated') {
    visible = [...visible].sort((a, b) => avg(b.id) - avg(a.id));
  }

  return (
    <>
      <header>
        <Link className="brand" href="/">
          <span className="brand-icon">
            <Diamond size={23} />
          </span>
          The Ring Circle
          <span className="brand-sub">THE SECRET SHORTLIST</span>
        </Link>
        {authed && (
          <button
            className="profile"
            onClick={() => login('')}
            aria-label="Log out and switch name"
            title="Switch name"
          >
            {person ? (
              <>
                <span className={'avatar a' + people.indexOf(person)}>
                  {person[0]}
                </span>
                <span>{person}</span>
                <LogOut size={16} />
              </>
            ) : (
              <>Choose your name</>
            )}
          </button>
        )}
      </header>

      <main>
        <section className="intro">
          <div className="eyebrow">
            <span /> KEEP ME STRAIGHT HAHA
          </div>
          <h1>
            Let’s find <em>the one.</em>
          </h1>
          <p>One place to see them all!</p>
          <div className="intro-bottom">
            <div className="crew">
              <div className="avatars">
                {people.map((p, i) => (
                  <span key={p} className={'avatar a' + i} title={p}>
                    {p[0]}
                  </span>
                ))}
              </div>
              <span>Five of us. One secret mission.</span>
            </div>
            <button
              className="primary"
              onClick={() => setModal(true)}
              disabled={!authed || !person}
            >
              <Plus size={20} /> Add a ring
            </button>
          </div>
          <Diamond className="hero-gem" strokeWidth={0.6} />
        </section>

        {authed && (
          <section className={'brief' + (briefOpen ? ' open' : '')}>
            <button
              type="button"
              className="brief-toggle"
              aria-expanded={briefOpen}
              onClick={() => setBriefOpen((o) => !o)}
            >
              <span className="brief-icon">
                <Sparkles size={17} />
              </span>
              <span className="brief-heading">
                <span className="brief-title-row">
                  <strong>What we know so far</strong>
                  <span className="brief-count">{data.learnings.length}</span>
                </span>
                <span className="brief-sub">
                  {data.learnings.length
                    ? briefOpen
                      ? canEditNotes
                        ? 'Your running notes on what she loves'
                        : 'Mica’s running notes on what she loves'
                      : data.learnings[0].body
                    : canEditNotes
                      ? 'Tap to add clues, preferences, and sizing'
                      : 'Mica’s running notes on what she loves'}
                </span>
              </span>
              <ChevronDown size={19} className="brief-chevron" />
            </button>

            {briefOpen && (
              <div className="brief-body">
                {data.learnings.length ? (
                  <ul className="brief-list">
                    {data.learnings.map((item) => (
                      <li key={item.id}>
                        {canEditNotes && editingId === item.id ? (
                          <form
                            className="brief-edit-form"
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const trimmed = editingBody.trim();
                              if (!trimmed) return;
                              if (
                                await save({
                                  action: 'edit-learning',
                                  id: item.id,
                                  body: trimmed,
                                })
                              ) {
                                setEditingId(null);
                                setEditingBody('');
                              }
                            }}
                          >
                            <input
                              value={editingBody}
                              onChange={(e) => setEditingBody(e.target.value)}
                              maxLength={500}
                              autoFocus
                              aria-label="Edit ring note"
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  setEditingId(null);
                                  setEditingBody('');
                                }
                              }}
                            />
                            <div className="brief-edit-actions">
                              <button
                                type="submit"
                                className="brief-save"
                                disabled={busy || !editingBody.trim()}
                                aria-label="Save note"
                              >
                                <Check size={16} /> Save
                              </button>
                              <button
                                type="button"
                                className="brief-cancel"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditingBody('');
                                }}
                                aria-label="Cancel editing"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <span className="brief-dot" aria-hidden="true" />
                            <span className="brief-text">{item.body}</span>
                            {canEditNotes && (
                              <span className="brief-actions">
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={'Edit note: ' + item.body}
                                  title="Edit"
                                  onClick={() => {
                                    setEditingId(item.id);
                                    setEditingBody(item.body);
                                  }}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={'Delete note: ' + item.body}
                                  title="Delete"
                                  onClick={() =>
                                    save({
                                      action: 'delete-learning',
                                      id: item.id,
                                    })
                                  }
                                >
                                  <Trash2 size={15} />
                                </button>
                              </span>
                            )}
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="brief-empty">
                    {canEditNotes
                      ? 'Start jotting down what we learn — shapes, metals, sizing, or hints she drops.'
                      : 'Mica hasn’t added any notes just yet — check back as clues come in.'}
                  </p>
                )}

                {canEditNotes ? (
                  <form
                    className="brief-add-form"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const trimmed = newLearning.trim();
                      if (!trimmed) return;
                      if (
                        await save({
                          action: 'add-learning',
                          body: trimmed,
                        })
                      ) {
                        setNewLearning('');
                      }
                    }}
                  >
                    <input
                      value={newLearning}
                      onChange={(e) => setNewLearning(e.target.value)}
                      maxLength={500}
                      placeholder="Add something we learned (e.g. yellow gold, oval cut)…"
                      aria-label="Add a ring note"
                    />
                    <button
                      type="submit"
                      className="primary"
                      disabled={busy || !newLearning.trim()}
                    >
                      <Plus size={17} /> Add
                    </button>
                  </form>
                ) : (
                  <p className="brief-footer">Maintained by Mica</p>
                )}
              </div>
            )}
          </section>
        )}

        <section className="board">
          <div className="board-title">
            <h2>
              The shortlist <span>{data.rings.length}</span>
            </h2>
            <select
              aria-label="Sort rings"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option>Newest first</option>
              <option>Highest rated</option>
            </select>
          </div>

          <div className="tabs">
            {['All rings', 'Top rated', 'My picks', 'To rate'].map((t) => (
              <button
                key={t}
                className={filter === t ? 'active' : ''}
                onClick={() => setFilter(t)}
              >
                {t === 'Top rated' && <Star size={15} />} {t}
              </button>
            ))}
          </div>

          {error && (
            <div className="error" role="alert">
              {error} <button onClick={load}>Retry</button>
            </div>
          )}

          {!authChecked || (authed && loading) ? (
            <div className="empty">Gathering the shortlist…</div>
          ) : !authed ? (
            <div className="empty">Enter the circle password to unlock the shortlist.</div>
          ) : !visible.length ? (
            <div className="empty">
              <span className="empty-icon">
                <Diamond size={38} strokeWidth={1} />
              </span>
              <h2>
                {data.rings.length
                  ? 'No rings here just yet.'
                  : 'Every “yes” starts with a little searching.'}
              </h2>
              <p>
                {data.rings.length
                  ? 'Try another tab, or add a new find.'
                  : 'Found something she’d love? Add a photo or a link and let the circle weigh in.'}
              </p>
              <button className="primary" onClick={() => setModal(true)}>
                <Plus size={18} /> Add {data.rings.length ? 'a' : 'the first'} ring
              </button>
              <div className="steps">
                <span>
                  <Camera size={18} /> Share a find
                </span>
                <span>
                  <Star size={18} /> Rate it 1–5
                </span>
                <span>
                  <MessageCircle size={18} /> Talk it over
                </span>
              </div>
            </div>
          ) : (
            <div className="grid">
              {visible.map((r) => (
                <article key={r.id}>
                  <button className="ring-photo" onClick={() => setDetail(r)}>
                    {r.image ? (
                      <img src={r.image} alt={r.title} />
                    ) : (
                      <div className="no-photo">
                        <Diamond size={64} strokeWidth={0.7} />
                        <span>A promising find</span>
                      </div>
                    )}
                    <span className="score">
                      <Star size={14} fill="currentColor" />
                      {avg(r.id) ? avg(r.id).toFixed(1) : 'Unrated'}
                    </span>
                  </button>
                  <div className="card-body">
                    <small>ADDED BY {r.author.toUpperCase()}</small>
                    <button
                      className="title-button"
                      onClick={() => setDetail(r)}
                    >
                      <h3>{r.title}</h3>
                    </button>
                    {r.note && <p className="note">{r.note}</p>}
                    <div className="rating-label">
                      Your rating{' '}
                      <span>
                        {data.ratings.find(
                          (v) => v.ring === r.id && v.person === person
                        )?.score || '—'}
                        /5
                      </span>
                    </div>
                    <div className="stars">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          disabled={busy}
                          aria-label={'Rate ' + r.title + ' ' + n + ' out of 5'}
                          key={n}
                          onClick={() =>
                            save({ action: 'rate', ring: r.id, score: n })
                          }
                        >
                          <Star
                            fill={
                              (data.ratings.find(
                                (v) => v.ring === r.id && v.person === person
                              )?.score || 0) >= n
                                ? 'currentColor'
                                : 'none'
                            }
                          />
                        </button>
                      ))}
                    </div>
                    <div className="card-footer">
                      <button onClick={() => setDetail(r)}>
                        <MessageCircle size={16} />
                        {data.comments.filter((c) => c.ring === r.id).length}{' '}
                        comments
                      </button>
                      {r.url && (
                        <a href={r.url} target="_blank" rel="noreferrer">
                          View ring <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer>
          <Heart size={14} /> A little circle, a big decision.
        </footer>
      </main>

      {authChecked && !authed && (
        <div className="overlay">
          <section className="dialog login">
            <span className="empty-icon">
              <Lock size={30} />
            </span>
            <div className="eyebrow">THE SECRET SHORTLIST</div>
            <h2>Welcome to the circle.</h2>
            <p>Enter the shared password to unlock the shortlist.</p>
            <form className="login-form" onSubmit={unlock}>
              <label>
                Site password
                <input
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </label>
              {authError && (
                <p role="alert" className="error">
                  {authError}
                </p>
              )}
              <button className="primary full" disabled={authBusy}>
                {authBusy ? 'Unlocking…' : 'Unlock circle'}
              </button>
            </form>
          </section>
        </div>
      )}

      {authChecked && authed && !person && (
        <div className="overlay">
          <section className="dialog login">
            <span className="empty-icon">
              <Diamond size={34} />
            </span>
            <div className="eyebrow">YOU’RE IN THE CIRCLE</div>
            <h2>Hey, ring detective.</h2>
            <p>
              Choose your name to add finds, rate rings, and join the
              conversation.
            </p>
            <div className="people">
              {people.map((p, i) => (
                <button key={p} onClick={() => login(p)}>
                  <span className={'avatar a' + i}>{p[0]}</span>
                  {p}
                  <Plus size={17} />
                </button>
              ))}
            </div>
            <small>
              Picked the wrong name? You can switch anytime from the top right.
            </small>
            <div className="lock-row">
              <button type="button" className="text-link" onClick={lockSite}>
                Lock site
              </button>
            </div>
          </section>
        </div>
      )}

      {authed && modal && (
        <div className="overlay">
          <section className="dialog">
            <button
              className="close"
              aria-label="Close"
              onClick={() => setModal(false)}
            >
              <X />
            </button>
            <div className="eyebrow">A NEW POSSIBILITY</div>
            <h2>Add to the shortlist</h2>
            <p>A photo, a link, a little “what do you think?”</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                setBusy(true);
                let image = String(fd.get('image') || '');
                const photo = fd.get('photo');
                if (photo instanceof File && photo.size) {
                  if (
                    !ALLOWED_PHOTO_TYPES.includes(photo.type) ||
                    photo.size > 10 * 1024 * 1024
                  ) {
                    setError(
                      'Choose a JPG, PNG, WebP or HEIC photo under 10 MB.'
                    );
                    setBusy(false);
                    return;
                  }
                  try {
                    const ext =
                      photo.name
                        .split('.')
                        .pop()
                        ?.toLowerCase()
                        .replace(/[^a-z0-9]/g, '') || 'jpg';
                    const blob = await upload(
                      `rings/${crypto.randomUUID()}.${ext}`,
                      photo,
                      {
                        access: 'public',
                        handleUploadUrl: '/api/photo',
                      }
                    );
                    image = blob.url;
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : 'Photo upload failed'
                    );
                    setBusy(false);
                    return;
                  }
                }
                if (
                  await save({
                    action: 'add',
                    title: fd.get('title'),
                    url: fd.get('url'),
                    note: fd.get('note'),
                    image,
                  })
                ) {
                  setModal(false);
                }
              }}
            >
              <label>
                Ring name
                <input
                  name="title"
                  required
                  maxLength={120}
                  placeholder="The oval with the gold band…"
                />
              </label>
              <label>
                Product link <span>optional</span>
                <input name="url" type="url" placeholder="https://…" />
              </label>
              <label className="upload">
                <Camera size={23} />
                <strong>Add a photo</strong>
                <span>Choose from your photo library · up to 10 MB</span>
                <input
                  name="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                />
              </label>
              <label>
                Or a photo URL <span>optional</span>
                <input name="image" type="url" placeholder="https://…" />
              </label>
              <label>
                Your first thoughts <span>optional</span>
                <textarea
                  name="note"
                  maxLength={2000}
                  placeholder="Love the shape. What do you all think?"
                />
              </label>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <button className="primary full" disabled={busy}>
                {busy ? 'Saving…' : 'Add ring'}
                <Plus size={18} />
              </button>
            </form>
          </section>
        </div>
      )}

      {authed && detail && (
        <div className="overlay">
          <section className="dialog">
            <button
              className="close"
              aria-label="Close"
              onClick={() => setDetail(null)}
            >
              <X />
            </button>
            {detail.image && (
              <img
                className="detail-photo"
                src={detail.image}
                alt={detail.title}
              />
            )}
            <h2>{detail.title}</h2>
            <p>{detail.note}</p>
            {detail.url && (
              <a
                className="product-link"
                href={detail.url}
                target="_blank"
                rel="noreferrer"
              >
                View product <ExternalLink size={16} />
              </a>
            )}
            <h3>The circle’s ratings</h3>
            <div className="votes">
              {people.map((p) => (
                <div key={p}>
                  <span>{p}</span>
                  <strong>
                    {data.ratings.find(
                      (v) => v.ring === detail.id && v.person === p
                    )?.score || '—'}{' '}
                    / 5
                  </strong>
                </div>
              ))}
            </div>
            <h3>Talk it over</h3>
            <div className="comments">
              {data.comments
                .filter((c) => c.ring === detail.id)
                .map((c) => (
                  <div key={c.id}>
                    <strong>{c.person}</strong>
                    <small>{new Date(c.created).toLocaleDateString()}</small>
                    <p>{c.body}</p>
                  </div>
                ))}
              {!data.comments.some((c) => c.ring === detail.id) && (
                <p>Be the first to share your thoughts.</p>
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.currentTarget;
                const body = new FormData(f).get('body');
                if (await save({ action: 'comment', ring: detail.id, body })) {
                  f.reset();
                }
              }}
            >
              <label>
                Your comment
                <textarea
                  required
                  name="body"
                  maxLength={2000}
                  placeholder="What do you think?"
                />
              </label>
              <button className="primary full" disabled={busy}>
                {busy ? 'Posting…' : 'Post comment'}
                <MessageCircle size={17} />
              </button>
            </form>
            {error && <p className="error">{error}</p>}
          </section>
        </div>
      )}
    </>
  );
}
