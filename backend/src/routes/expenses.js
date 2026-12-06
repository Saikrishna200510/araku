import express from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFields } from '../middleware/validate.js';

const router = express.Router();

function computeBudgetAnalytics(expenses, friends) {
  const friendMap = Object.fromEntries(friends.map((f) => [f.friendId, f]));
  const balances = {};
  const paidTotals = {};
  const owedTotals = {};
  const categoryTotals = {};

  for (const f of friends) {
    balances[f.friendId] = 0;
    paidTotals[f.friendId] = 0;
    owedTotals[f.friendId] = 0;
  }

  let totalSpent = 0;

  for (const exp of expenses) {
    const amt = Number(exp.amount || 0);
    totalSpent += amt;
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + amt;

    if (balances[exp.paidBy] === undefined) balances[exp.paidBy] = 0;
    balances[exp.paidBy] += amt;
    paidTotals[exp.paidBy] = (paidTotals[exp.paidBy] || 0) + amt;

    const splitList = exp.splitBetween?.length ? exp.splitBetween : friends.map((f) => f.friendId);
    const share = amt / splitList.length;
    for (const fid of splitList) {
      if (balances[fid] === undefined) balances[fid] = 0;
      balances[fid] -= share;
      owedTotals[fid] = (owedTotals[fid] || 0) + share;
    }
  }

  // Greedy minimum-cash-flow settlement calculator
  const debtors = [];
  const creditors = [];
  for (const [fid, bal] of Object.entries(balances)) {
    const rounded = Math.round(bal * 100) / 100;
    if (rounded < -0.5) debtors.push({ friendId: fid, amount: -rounded });
    else if (rounded > 0.5) creditors.push({ friendId: fid, amount: rounded });
  }
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const transfer = Math.min(debtors[i].amount, creditors[j].amount);
    settlements.push({
      fromId: debtors[i].friendId,
      fromName: friendMap[debtors[i].friendId]?.name || debtors[i].friendId,
      toId: creditors[j].friendId,
      toName: friendMap[creditors[j].friendId]?.name || creditors[j].friendId,
      amount: Math.round(transfer),
    });
    debtors[i].amount -= transfer;
    creditors[j].amount -= transfer;
    if (debtors[i].amount < 0.5) i++;
    if (creditors[j].amount < 0.5) j++;
  }

  const perPersonSummary = friends.map((f) => ({
    friendId: f.friendId,
    name: f.name,
    nickname: f.nickname,
    avatar: f.avatar,
    paid: Math.round(paidTotals[f.friendId] || 0),
    share: Math.round(owedTotals[f.friendId] || 0),
    netBalance: Math.round(balances[f.friendId] || 0),
  }));

  return {
    totalSpent: Math.round(totalSpent),
    perPersonAverage: friends.length ? Math.round(totalSpent / friends.length) : 0,
    categoryTotals,
    perPersonSummary,
    settlements,
  };
}

router.get('/', async (_req, res) => {
  const expenses = (await db.list('Expenses')).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const friends = await db.list('Friends');
  const splits = await db.list('ExpenseSplits');
  const trip = await db.get('TripDetails', 'araku-2026');
  const analytics = computeBudgetAnalytics(expenses, friends);

  res.json({
    expenses,
    splits,
    budgetTarget: trip?.totalBudgetTarget || 0,
    analytics,
  });
});

router.post('/', requireAuth, requireFields(['title', 'category', 'amount', 'paidBy']), async (req, res) => {
  const friends = await db.list('Friends');
  const amount = Number(req.body.amount);
  if (Number.isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number' });
  }

  const splitBetween =
    Array.isArray(req.body.splitBetween) && req.body.splitBetween.length > 0
      ? req.body.splitBetween
      : friends.map((f) => f.friendId);

  const now = new Date().toISOString();
  const expense = {
    expenseId: `exp-${uuid().slice(0, 8)}`,
    title: req.body.title,
    category: req.body.category,
    amount,
    paidBy: req.body.paidBy,
    splitBetween,
    date: req.body.date || now.slice(0, 10),
    notes: req.body.notes || '',
    createdBy: req.user.friendId,
    createdAt: now,
  };
  await db.put('Expenses', expense);

  const share = Number((amount / splitBetween.length).toFixed(2));
  for (const fid of splitBetween) {
    await db.put('ExpenseSplits', {
      splitId: `${expense.expenseId}_${fid}`,
      expenseId: expense.expenseId,
      friendId: fid,
      paidBy: expense.paidBy,
      amount: share,
      settled: fid === expense.paidBy,
      createdAt: now,
    });
  }

  const io = req.app.get('io');
  io?.emit('expense:updated', { expense });

  res.status(201).json({ expense });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const exp = await db.get('Expenses', req.params.id);
  if (!exp) return res.status(404).json({ error: 'Expense not found' });
  if (
    req.user.role !== 'super_admin' &&
    exp.createdBy !== req.user.friendId &&
    exp.paidBy !== req.user.friendId
  ) {
    return res.status(403).json({ error: 'Only Admin or expense creator can delete' });
  }
  await db.delete('Expenses', req.params.id);
  const splits = await db.findBy('ExpenseSplits', (s) => s.expenseId === req.params.id);
  for (const s of splits) {
    await db.delete('ExpenseSplits', s.splitId);
  }
  res.json({ success: true });
});

export default router;
