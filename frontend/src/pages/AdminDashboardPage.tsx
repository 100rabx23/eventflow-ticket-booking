import { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  CreditCard,
  Edit3,
  LayoutDashboard,
  Plus,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  adminApi,
  bookingsApi,
  eventsApi,
  type AdminOverviewResponse,
} from '../services/api';
import type { EventItem } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatINR } from '../utils/currency';

type AdminTab = 'events' | 'payments' | 'verify' | 'audit';

interface EventFormState {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  city: string;
  language: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  availableSeats: string;
  imageUrl: string;
}

const emptyForm: EventFormState = {
  eventCode: '',
  name: '',
  description: '',
  venue: '',
  city: 'Mumbai',
  language: 'Hindi / English',
  category: 'concert',
  dateTime: '',
  ticketPrice: '999',
  availableSeats: '100',
  imageUrl: '',
};

function toLocalDatetimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Event modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Add seats modal
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [addingSeats, setAddingSeats] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // QR Verification
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    message: string;
    details?: string;
  } | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [eventsRes, overviewRes] = await Promise.all([
        eventsApi.list(true),
        adminApi.overview(),
      ]);
      setEvents(eventsRes.events);
      setOverview(overviewRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const notifySuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (evt: EventItem) => {
    setEditingId(evt.id);
    setForm({
      eventCode: evt.eventCode,
      name: evt.name,
      description: evt.description || '',
      venue: evt.venue,
      city: evt.city || 'Mumbai',
      language: evt.language || 'English',
      category: evt.category,
      dateTime: toLocalDatetimeInput(evt.dateTime),
      ticketPrice: String(evt.ticketPrice),
      availableSeats: String(evt.availableSeats),
      imageUrl: evt.imageUrl || '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    try {
      setSaving(true);
      const payload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        venue: form.venue.trim(),
        city: form.city.trim() || 'Mumbai',
        language: form.language.trim() || 'English',
        category: form.category.trim().toLowerCase(),
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        availableSeats: Number(form.availableSeats),
        imageUrl: form.imageUrl.trim() || undefined,
      };

      if (editingId) {
        await eventsApi.update(editingId, payload);
        notifySuccess('Event updated successfully.');
      } else {
        await eventsApi.create(payload);
        notifySuccess('Event created successfully.');
      }
      setFormOpen(false);
      await fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSeatsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatsTarget) return;
    try {
      setAddingSeats(true);
      await eventsApi.addSeats(seatsTarget.id, Number(seatsToAdd));
      setSeatsTarget(null);
      notifySuccess(`Added ${seatsToAdd} seats to ${seatsTarget.name}.`);
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setAddingSeats(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await eventsApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      notifySuccess('Event deleted.');
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleVerifyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyResult(null);
    if (!verifyCode.trim()) return;

    try {
      setVerifying(true);
      const res = await bookingsApi.verifyTicket(verifyCode.trim());
      setVerifyResult({
        valid: true,
        message: `Valid Pass for ${res.booking.holder.name} (${res.booking.tickets} Admits)`,
        details: `${res.booking.event.name} · ${res.booking.event.venue}, ${res.booking.event.city}`,
      });
      await fetchData();
    } catch (err) {
      setVerifyResult({
        valid: false,
        message: err instanceof Error ? err.message : 'Ticket verification failed',
      });
    } finally {
      setVerifying(false);
    }
  };

  const upcomingCount = events.filter(
    (e) => new Date(e.dateTime).getTime() > Date.now()
  ).length;
  const totalSeats = events.reduce((sum, e) => sum + e.availableSeats, 0);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'events', label: 'Events Inventory', icon: LayoutDashboard },
    { id: 'payments', label: 'Payments & Revenue', icon: CreditCard },
    { id: 'verify', label: 'Verify Ticket QR', icon: QrCode },
    { id: 'audit', label: 'Audit Trail', icon: Activity },
  ];

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      {/* Sidebar */}
      <aside className="w-full shrink-0 lg:w-60">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs">
          <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Admin Console
          </p>
          <nav className="mt-1 flex gap-1 overflow-x-auto lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? 'bg-[#F84464]/10 text-[#F84464]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-1 flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
            >
              <PlusCircle className="h-4 w-4" />
              New Event
            </button>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {navItems.find((i) => i.id === activeTab)?.label}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage events, Razorpay transactions, QR entry verification, and security logs.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E03454]"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        </div>

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {successMsg}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Upcoming Shows</span>
              <Calendar className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {upcomingCount}{' '}
              <span className="text-xs font-normal text-slate-400">
                / {events.length} total
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Available Seats</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {totalSeats.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Confirmed Revenue</span>
              <CreditCard className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatINR(overview?.stats.totalRevenueInr ?? 0)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Registered Users</span>
              <ShieldCheck className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {overview?.stats.totalUsers ?? 0}
            </p>
          </div>
        </div>

        {/* Tab 1: Events Table */}
        {activeTab === 'events' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Date & Venue</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Seats</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                        Loading events...
                      </td>
                    </tr>
                  ) : events.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                        No events found. Create your first event to get started.
                      </td>
                    </tr>
                  ) : (
                    events.map((evt) => (
                      <tr key={evt.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">{evt.name}</p>
                          <p className="text-xs text-slate-400">
                            {evt.eventCode} · <span className="capitalize">{evt.category}</span>
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          <p>{new Date(evt.dateTime).toLocaleString('en-IN')}</p>
                          <p className="text-slate-400">
                            {evt.venue}, {evt.city || 'Mumbai'}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {formatINR(evt.ticketPrice)}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              evt.availableSeats > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {evt.availableSeats}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSeatsTarget(evt);
                                setSeatsToAdd('25');
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              + Seats
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(evt)}
                              aria-label={`Edit ${evt.name}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(evt)}
                              aria-label={`Delete ${evt.name}`}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Payments & Bookings */}
        {activeTab === 'payments' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Payment Ref</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!overview?.recentBookings.length ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    overview.recentBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900">{b.user.name}</p>
                          <p className="text-xs text-slate-400">{b.user.email}</p>
                        </td>
                        <td className="px-5 py-4 text-xs">
                          <p className="font-medium text-slate-800">{b.event.name}</p>
                          <p className="text-slate-400">
                            {b.tickets} ticket(s) · {b.ticketCode || b.event.eventCode}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs">
                          <code className="font-mono text-slate-600">
                            {b.paymentId || 'DIRECT'}
                          </code>
                          {b.paymentMethod && (
                            <p className="text-[11px] text-slate-400">{b.paymentMethod}</p>
                          )}
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {formatINR(b.totalPrice)}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              b.status === 'CONFIRMED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {b.status} ({b.paymentStatus || 'PAID'})
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Verify Ticket QR */}
        {activeTab === 'verify' && (
          <div className="max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Entry Gate QR Ticket Verifier
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Validate HMAC-SHA256 signed ticket passes (e.g. <code>EF-XXXXXXXX-XXXXXXXXXXXX</code>). Cancelled tickets are automatically rejected.
            </p>

            <form onSubmit={handleVerifyTicket} className="mt-4 flex gap-2">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Paste ticket code (EF-...)"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm focus:border-[#F84464] focus:outline-none"
              />
              <button
                type="submit"
                disabled={verifying}
                className="rounded-xl bg-[#1F2533] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {verifying ? 'Checking...' : 'Verify'}
              </button>
            </form>

            {verifyResult && (
              <div
                className={`mt-4 rounded-xl border p-4 text-sm ${
                  verifyResult.valid
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                <p className="font-semibold">{verifyResult.message}</p>
                {verifyResult.details && (
                  <p className="mt-1 text-xs opacity-80">{verifyResult.details}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Audit Trail */}
        {activeTab === 'audit' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-5 py-3.5">Actor</th>
                    <th className="px-5 py-3.5">Action</th>
                    <th className="px-5 py-3.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!overview?.auditLogs.length ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                        No audit entries recorded yet.
                      </td>
                    </tr>
                  ) : (
                    overview.auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-medium text-slate-800">
                          {log.actorEmail}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {log.details}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Create / Edit Event Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-modal-pop max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Event Code
                  </label>
                  <input
                    required
                    value={form.eventCode}
                    onChange={(e) =>
                      setForm({ ...form, eventCode: e.target.value })
                    }
                    placeholder="MUM-CONC-09"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                  >
                    <option value="concert">Concert</option>
                    <option value="comedy">Comedy</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                    <option value="conference">Conference</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    City
                  </label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Mumbai"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Language
                  </label>
                  <input
                    required
                    value={form.language}
                    onChange={(e) =>
                      setForm({ ...form, language: e.target.value })
                    }
                    placeholder="Hindi / English"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Event Name
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Autumn Jazz Festival"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Venue
                </label>
                <input
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder="Jio World Garden, BKC"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.dateTime}
                    onChange={(e) =>
                      setForm({ ...form, dateTime: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.ticketPrice}
                    onChange={(e) =>
                      setForm({ ...form, ticketPrice: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Available Seats
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={form.availableSeats}
                    onChange={(e) =>
                      setForm({ ...form, availableSeats: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Image URL (optional)
                </label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                  placeholder="https://images.unsplash.com/..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Description (optional)
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Brief overview of the event..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="animate-shake rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#F84464] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E03454] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatsTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-modal-pop w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Add Seats</h2>
            <p className="mt-1 text-sm text-slate-500">
              Increase seat capacity for{' '}
              <span className="font-medium text-slate-700">{seatsTarget.name}</span>.
            </p>
            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Seats to add
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#F84464] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSeatsTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="rounded-xl bg-[#F84464] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E03454] disabled:opacity-60"
                >
                  {addingSeats ? 'Adding...' : 'Add Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this event?"
          description={`Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.eventCode})? This action cannot be undone.`}
          confirmLabel="Delete Event"
          isLoading={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  );
}
