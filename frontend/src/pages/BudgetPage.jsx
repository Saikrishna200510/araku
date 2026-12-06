import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  IndianRupee,
  PieChart,
  Plus,
  Receipt,
  Scale,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/common/GlassCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

const CATEGORIES = [
  'Transportation',
  'Accommodation',
  'Food',
  'Tickets',
  'Shopping',
  'Other expenses',
];

export default function BudgetPage() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { friends } = useTrip();
  const { socket, showToast } = useSocket();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Food',
    amount: '',
    paidBy: '',
    splitBetween: [],
    notes: '',
  });

  const [apiError, setApiError] = useState('');

  const loadBudget = async () => {
    try {
      const res = await api.get('/api/expenses');
      setData(res);
      setApiError('');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBudget();
  }, []);

  useEffect(() => {
    if (friends.length > 0 && !form.paidBy) {
      setForm((prev) => ({
        ...prev,
        paidBy: user?.friendId || friends[0].friendId,
        splitBetween: friends.map((f) => f.friendId),
      }));
    }
  }, [friends, user]);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = () => loadBudget();
    socket.on('expense:updated', onUpdated);
    return () => socket.off('expense:updated', onUpdated);
  }, [socket]);

  const toggleSplitMember = (fid) => {
    setForm((prev) => {
      const exists = prev.splitBetween.includes(fid);
      return {
        ...prev,
        splitBetween: exists
          ? prev.splitBetween.filter((id) => id !== fid)
          : [...prev.splitBetween, fid],
      };
    });
  };

  const addExpense = async (e) => {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) return;
    try {
      await api.post('/api/expenses', {
        ...form,
        amount: Number(form.amount),
      });
      setModalOpen(false);
      setForm((prev) => ({ ...prev, title: '', amount: '', notes: '' }));
      showToast('Expense Added', 'Settlements recalculated automatically!');
      loadBudget();
    } catch (err) {
      showToast('Error', err.message);
    }
  };

  const deleteExpense = async (id) => {
    if (!window.confirm('Remove this expense?')) return;
    await api.del(`/api/expenses/${id}`);
    loadBudget();
  };

  if (loading) return <LoadingSpinner label="Calculating shared expenses..." />;
  if (!data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-2">
        <h2 className="font-display font-bold text-xl">Budget Tracker Unavailable</h2>
        <p className="text-sm text-slate-500">{apiError || 'Backend API is not connected yet.'}</p>
      </div>
    );
  }

  const { expenses, budgetTarget, analytics } = data;
  const friendNameMap = Object.fromEntries(friends.map((f) => [f.friendId, f.name]));
  const pct = budgetTarget > 0 ? Math.min(100, Math.round((analytics.totalSpent / budgetTarget) * 100)) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Smart Group Splitwise
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
            Trip Budget & Settlement Tracker
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Track shared costs across all 6 categories, per-person spending, and instant minimum-transfer settlements.
          </p>
        </div>

        {isAuthenticated && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl warm-cta text-white font-bold shadow-lg"
          >
            <Plus className="w-4 h-4" /> Add Expense
          </button>
        )}
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard>
          <div className="text-xs font-bold text-slate-500">Total Trip Spend</div>
          <div className="text-3xl font-black font-display text-emerald-700 dark:text-emerald-300 mt-1">
            ₹{analytics.totalSpent.toLocaleString('en-IN')}
          </div>
          {budgetTarget > 0 ? (
            <>
              <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-orange-500" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-[11px] text-slate-500 mt-1">{pct}% of ₹{budgetTarget.toLocaleString('en-IN')} target</div>
            </>
          ) : (
            <div className="text-[11px] text-slate-500 mt-2">No budget cap set</div>
          )}
        </GlassCard>

        <GlassCard>
          <div className="text-xs font-bold text-slate-500">Per-Person Average</div>
          <div className="text-3xl font-black font-display text-sky-600 dark:text-sky-400 mt-1">
            ₹{analytics.perPersonAverage.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-2">Across {friends.length} friends</div>
        </GlassCard>

        <GlassCard>
          <div className="text-xs font-bold text-slate-500">Pending Settlements</div>
          <div className="text-3xl font-black font-display text-orange-500 mt-1">
            {analytics.settlements.length} Transfers
          </div>
          <div className="text-[11px] text-slate-500 mt-2">Minimized settle-up plan</div>
        </GlassCard>

        <GlassCard>
          <div className="text-xs font-bold text-slate-500">Logged Receipts</div>
          <div className="text-3xl font-black font-display mt-1">{expenses.length}</div>
          <div className="text-[11px] text-slate-500 mt-2">Real-time synced</div>
        </GlassCard>
      </div>

      {/* Settlement Calculator + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard hover={false} className="lg:col-span-6 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Scale className="w-5 h-5 text-orange-500" /> Settlement Calculator (Who Pays Whom)
          </h2>
          <div className="space-y-2.5">
            {analytics.settlements.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-slate-800/80 border border-emerald-200/60 dark:border-slate-700"
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  <span className="text-rose-600 dark:text-rose-400">{s.fromName}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">{s.toName}</span>
                </div>
                <span className="px-3 py-1 rounded-xl bg-orange-500 text-white font-black text-sm">
                  ₹{s.amount.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            {analytics.settlements.length === 0 && (
              <p className="text-sm text-emerald-700 font-semibold py-4 text-center">
                Everyone is completely settled up!
              </p>
            )}
          </div>
        </GlassCard>

        <GlassCard hover={false} className="lg:col-span-6 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <PieChart className="w-5 h-5 text-sky-500" /> Category Breakdown
          </h2>
          <div className="space-y-3">
            {CATEGORIES.map((cat) => {
              const amt = analytics.categoryTotals[cat] || 0;
              const sharePct = analytics.totalSpent ? Math.round((amt / analytics.totalSpent) * 100) : 0;
              return (
                <div key={cat}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>{cat}</span>
                    <span>₹{amt.toLocaleString('en-IN')} ({sharePct}%)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-sky-500"
                      style={{ width: `${sharePct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      </div>

      {/* Individual Contributions Table */}
      <GlassCard hover={false} className="space-y-4">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-600" /> Individual Contributions & Net Balances
        </h2>
        {analytics.perPersonSummary.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No friends added yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-xs uppercase text-slate-500">
                  <th className="py-2.5">Friend</th>
                  <th className="py-2.5">Total Paid</th>
                  <th className="py-2.5">Fair Share</th>
                  <th className="py-2.5 text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {analytics.perPersonSummary.map((p) => (
                  <tr key={p.friendId}>
                    <td className="py-3 flex items-center gap-2.5 font-bold">
                      <img src={p.avatar} alt={p.name} className="w-7 h-7 rounded-full" />
                      <span>{p.name}</span>
                    </td>
                    <td className="py-3 font-semibold">₹{p.paid.toLocaleString('en-IN')}</td>
                    <td className="py-3 text-slate-500">₹{p.share.toLocaleString('en-IN')}</td>
                    <td className={`py-3 text-right font-black ${
                      p.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {p.netBalance >= 0 ? `+₹${p.netBalance.toLocaleString('en-IN')} (Gets back)` : `-₹${Math.abs(p.netBalance).toLocaleString('en-IN')} (Owes)`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Expense History */}
      <GlassCard hover={false} className="space-y-4">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <Receipt className="w-5 h-5 text-orange-500" /> Expense History
        </h2>
        {expenses.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No expenses logged yet.</p>
        ) : (
          <div className="space-y-2.5">
            {expenses.map((ex) => (
              <div
                key={ex.expenseId}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{ex.title}</span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                      {ex.category}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Paid by <span className="font-semibold text-emerald-700 dark:text-emerald-400">{friendNameMap[ex.paidBy] || ex.paidBy}</span> • Split among {ex.splitBetween?.length || 0} friends • {ex.date}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display font-black text-lg">₹{Number(ex.amount).toLocaleString('en-IN')}</span>
                  {(isAdmin || user?.friendId === ex.paidBy || user?.friendId === ex.createdBy) && (
                    <button
                      onClick={() => deleteExpense(ex.expenseId)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Add Expense Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Shared Trip Expense">
        <form onSubmit={addExpense} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">Expense Description</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Amount (₹)</label>
              <div className="relative">
                <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  min={1}
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Who Paid?</label>
            <select
              value={form.paidBy}
              onChange={(e) => setForm({ ...form, paidBy: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {friends.map((f) => (
                <option key={f.friendId} value={f.friendId}>
                  {f.name} ({f.nickname})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Split Among ({form.splitBetween.length} selected)</label>
            <div className="flex flex-wrap gap-2">
              {friends.map((f) => {
                const active = form.splitBetween.includes(f.friendId);
                return (
                  <button
                    type="button"
                    key={f.friendId}
                    onClick={() => toggleSplitMember(f.friendId)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-500'
                    }`}
                  >
                    {f.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="w-full py-3 rounded-xl warm-cta text-white font-bold">
            Save Expense & Update Split
          </button>
        </form>
      </Modal>
    </div>
  );
}
