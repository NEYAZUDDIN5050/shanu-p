import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  CalendarCheck,
  LogOut,
  Menu,
  X,
  Search,
  Phone,
  Mail,
  Clock,
  Trash2,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  CheckCircle2,
  Hourglass,
  MessageCircle,
  RefreshCw,
  Users,
  Stethoscope,
} from 'lucide-react';
import { adminApi, clearToken } from '../../lib/adminApi';

// ---------------------------------------------------------------------------
// ⚠️ FIELD NAMES: this panel reads  name, phone, email, date, time,
// therapyType, message, status, createdAt  from each appointment.
// If your Appointment model uses different names, change them in ONE place:
// the `normalize()` function below.
// ---------------------------------------------------------------------------
const SLOT_LABELS = {
  morning: 'Morning · 9 AM – 12 PM',
  afternoon: 'Afternoon · 12 PM – 4 PM',
  evening: 'Evening · 4 PM – 8 PM',
};
function normalize(a) {
  return {
    id: a._id,
    name: a.name || 'Unknown',
    phone: a.phone || '',
    email: a.email || '',
    date: a.preferredDate ?? a.date,
    time: SLOT_LABELS[a.preferredTime] ?? a.preferredTime ?? a.time ?? '',
    therapyType: a.therapyType ?? 'General consultation',
    message: a.message || '',
    status: a.status || 'pending',
    createdAt: a.createdAt,
  };
}

const STATUS = {
  pending: { label: 'Pending', cls: 'bg-amber-500/15 text-amber-500' },
  confirmed: { label: 'Confirmed', cls: 'bg-sky-500/15 text-sky-500' },
  completed: { label: 'Completed', cls: 'bg-emerald-500/15 text-emerald-500' },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-500/15 text-rose-500' },
};
const FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');
}

function whatsappLink(phone) {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`; // assume India if no country code
  return `https://wa.me/${digits}`;
}

// ---------------------------------------------------------------------------
// Small UI pieces
// ---------------------------------------------------------------------------
function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.pending;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ y: -3 }}
      className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-muted">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10">
          <Icon className="h-[18px] w-[18px] text-accent" strokeWidth={2} />
        </span>
      </div>
      <p className="mt-3 font-heading text-3xl font-bold text-text">{value ?? '–'}</p>
    </motion.div>
  );
}

// Self-contained theme button. If you already have a ThemeToggle component
// (components/layout/ThemeToggle), swap it in here instead.
function ThemeButton() {
  const [dark, setDark] = useState(
    () => document.documentElement.getAttribute('data-theme') === 'dark'
  );
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    setDark(!dark);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-text-muted transition hover:text-accent"
    >
      {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Sidebar (fixed on desktop, slide-in drawer on mobile)
// ---------------------------------------------------------------------------
function Sidebar({ open, onClose, onLogout }) {
  const links = [
    { href: '#overview', icon: LayoutDashboard, label: 'Overview' },
    { href: '#appointments', icon: CalendarCheck, label: 'Appointments' },
  ];

  const content = (
    <div className="flex h-full flex-col bg-surface p-5">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white">
          <Stethoscope className="h-5 w-5" />
        </span>
        <div className="leading-tight">
          <p className="font-heading text-sm font-bold text-text">FIT AGAIN</p>
          <p className="text-xs text-text-muted">Admin panel</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {links.map(({ href, icon: Icon, label }) => (
          <a
            key={label}
            href={href}
            onClick={onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-muted transition hover:bg-accent/10 hover:text-accent"
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </a>
        ))}
      </nav>

      <button
        type="button"
        onClick={onLogout}
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-500 transition hover:bg-rose-500/10"
      >
        <LogOut className="h-[18px] w-[18px]" />
        Log out
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border lg:block">
        {content}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 left-0 z-50 w-64 border-r border-border lg:hidden"
            >
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

// ---------------------------------------------------------------------------
// Appointment detail drawer
// ---------------------------------------------------------------------------
function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-[var(--bg)] p-3.5">
      <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-accent/10">
        <Icon className="h-4 w-4 text-accent" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-text-muted">{label}</p>
        <div className="break-words text-sm font-medium text-text">{children}</div>
      </div>
    </div>
  );
}

function AppointmentDrawer({ appt, onClose, onStatus, onDelete, busy }) {
  return (
    <AnimatePresence>
      {appt && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            key="panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="font-heading text-lg font-semibold text-text">Appointment details</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-text-muted transition hover:bg-accent/10 hover:text-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Patient header */}
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 font-heading text-lg font-bold text-accent">
                  {initials(appt.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-heading text-lg font-semibold text-text">{appt.name}</p>
                  <StatusBadge status={appt.status} />
                </div>
              </div>

              <div className="space-y-2.5">
                <DetailRow icon={Stethoscope} label="Therapy">{appt.therapyType}</DetailRow>
                <DetailRow icon={CalendarDays} label="Preferred date">{formatDate(appt.date)}</DetailRow>
                <DetailRow icon={Clock} label="Preferred time">{appt.time || '—'}</DetailRow>
                <DetailRow icon={Phone} label="Phone">{appt.phone || '—'}</DetailRow>
                <DetailRow icon={Mail} label="Email">{appt.email || '—'}</DetailRow>
                {appt.message && (
                  <DetailRow icon={MessageCircle} label="Patient message">{appt.message}</DetailRow>
                )}
              </div>
              <p className="text-xs text-text-muted">Booked on {formatDate(appt.createdAt)}</p>

              {/* Quick contact */}
              <div className="grid grid-cols-3 gap-2">
                <a
                  href={appt.phone ? `tel:${appt.phone}` : undefined}
                  className="flex flex-col items-center gap-1 rounded-xl border border-border bg-[var(--bg)] py-3 text-xs font-medium text-text transition hover:border-accent/50 hover:text-accent"
                >
                  <Phone className="h-4 w-4" /> Call
                </a>
                <a
                  href={appt.phone ? whatsappLink(appt.phone) : undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1 rounded-xl border border-border bg-[var(--bg)] py-3 text-xs font-medium text-text transition hover:border-accent/50 hover:text-accent"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
                <a
                  href={appt.email ? `mailto:${appt.email}` : undefined}
                  className="flex flex-col items-center gap-1 rounded-xl border border-border bg-[var(--bg)] py-3 text-xs font-medium text-text transition hover:border-accent/50 hover:text-accent"
                >
                  <Mail className="h-4 w-4" /> Email
                </a>
              </div>

              {/* Status actions */}
              <div>
                <p className="mb-2 text-sm font-medium text-text">Update status</p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(STATUS).map(([key, s]) => (
                    <button
                      key={key}
                      type="button"
                      disabled={busy || appt.status === key}
                      onClick={() => onStatus(appt.id, key)}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed ${
                        appt.status === key
                          ? `${s.cls} border-transparent`
                          : 'border-border text-text-muted hover:border-accent/50 hover:text-text disabled:opacity-50'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-border p-5">
              <button
                type="button"
                disabled={busy}
                onClick={() => onDelete(appt.id)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 px-4 py-2.5 text-sm font-medium text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" /> Delete appointment
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Main dashboard
// ---------------------------------------------------------------------------
export default function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [list, setList] = useState({ appointments: [], total: 0, page: 1, pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [navOpen, setNavOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const selected = list.appointments.find((a) => a.id === selectedId) || null;

  // Debounce search so we don't hit the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const loadStats = useCallback(async () => {
    try {
      setStats(await adminApi.getStats());
    } catch {
      /* stats failing shouldn't block the list */
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getAppointments({ page, search: debouncedSearch, status });
      setList({ ...data, appointments: data.appointments.map(normalize) });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  const handleLogout = () => {
    clearToken();
    navigate('/admin/login', { replace: true });
  };

  const handleStatus = async (id, newStatus) => {
    setBusy(true);
    try {
      await adminApi.updateStatus(id, newStatus);
      setList((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status: newStatus } : a)),
      }));
      loadStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this appointment permanently? This cannot be undone.')) return;
    setBusy(true);
    try {
      await adminApi.deleteAppointment(id);
      setSelectedId(null);
      await Promise.all([loadAppointments(), loadStats()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const refresh = () => {
    loadAppointments();
    loadStats();
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-text">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} onLogout={handleLogout} />

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-[var(--bg)]/80 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-text-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-heading text-lg font-bold text-text sm:text-xl">Dashboard</h1>
              <p className="hidden text-xs text-text-muted sm:block">Manage patient appointments</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refresh}
              aria-label="Refresh"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-text-muted transition hover:text-accent"
            >
              <RefreshCw className={`h-[18px] w-[18px] ${loading ? 'animate-spin' : ''}`} />
            </button>
            <ThemeButton />
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-8">
          {/* Stats */}
          <section id="overview" className="scroll-mt-24 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={Users} label="Total bookings" value={stats?.total} delay={0} />
            <StatCard icon={Hourglass} label="Pending" value={stats?.pending} delay={0.06} />
            <StatCard icon={CalendarDays} label="Today" value={stats?.today} delay={0.12} />
            <StatCard icon={CheckCircle2} label="Completed" value={stats?.completed} delay={0.18} />
          </section>

          {/* Appointments */}
          <section id="appointments" className="scroll-mt-24">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-heading text-xl font-semibold text-text">Appointments</h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, email…"
                  className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-text outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>
            </div>

            {/* Status filter pills */}
            <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => { setStatus(f); setPage(1); }}
                  className={`flex-shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition ${
                    status === f
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-surface text-text-muted hover:border-accent/50 hover:text-text'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {error && (
              <p role="alert" className="mb-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
                {error}
              </p>
            )}

            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              {/* Desktop table */}
              <div className="hidden md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-[var(--bg)]/50 text-xs uppercase tracking-wider text-text-muted">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">Patient</th>
                      <th className="px-5 py-3.5 font-semibold">Therapy</th>
                      <th className="px-5 py-3.5 font-semibold">Date &amp; time</th>
                      <th className="px-5 py-3.5 font-semibold">Status</th>
                      <th className="px-5 py-3.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {loading && list.appointments.length === 0
                      ? Array.from({ length: 5 }).map((_, i) => (
                          <tr key={i} className="animate-pulse">
                            <td colSpan={5} className="px-5 py-4">
                              <div className="h-5 rounded bg-border/60" />
                            </td>
                          </tr>
                        ))
                      : list.appointments.map((a) => (
                          <tr
                            key={a.id}
                            onClick={() => setSelectedId(a.id)}
                            className="cursor-pointer transition-colors hover:bg-accent/5"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">
                                  {initials(a.name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-text">{a.name}</p>
                                  <p className="truncate text-xs text-text-muted">{a.phone || a.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-text-muted">{a.therapyType}</td>
                            <td className="px-5 py-4 text-text-muted">
                              {formatDate(a.date)}
                              {a.time && <span className="block text-xs">{a.time}</span>}
                            </td>
                            <td className="px-5 py-4"><StatusBadge status={a.status} /></td>
                            <td className="px-5 py-4 text-right text-xs font-medium text-accent">View →</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="divide-y divide-border md:hidden">
                {list.appointments.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className="flex w-full items-start gap-3 p-4 text-left transition-colors active:bg-accent/5"
                  >
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                      {initials(a.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-medium text-text">{a.name}</p>
                        <StatusBadge status={a.status} />
                      </div>
                      <p className="mt-0.5 truncate text-sm text-text-muted">{a.therapyType}</p>
                      <p className="mt-1 text-xs text-text-muted">
                        {formatDate(a.date)}{a.time ? ` · ${a.time}` : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Empty state */}
              {!loading && list.appointments.length === 0 && !error && (
                <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
                  <CalendarCheck className="h-10 w-10 text-text-muted/50" />
                  <p className="font-medium text-text">No appointments found</p>
                  <p className="text-sm text-text-muted">
                    {debouncedSearch || status !== 'all'
                      ? 'Try a different search or filter.'
                      : 'New bookings will appear here.'}
                  </p>
                </div>
              )}

              {/* Pagination */}
              {list.pages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-5 py-3.5">
                  <p className="text-xs text-text-muted">
                    Page {list.page} of {list.pages} · {list.total} total
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      aria-label="Previous page"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-muted transition hover:text-accent disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={page >= list.pages}
                      onClick={() => setPage((p) => p + 1)}
                      aria-label="Next page"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-muted transition hover:text-accent disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>

      <AppointmentDrawer
        appt={selected}
        onClose={() => setSelectedId(null)}
        onStatus={handleStatus}
        onDelete={handleDelete}
        busy={busy}
      />
    </div>
  );
}