import React, { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { supabase, MEMBERS, type Payment } from '@/lib/supabase';
import { getMemberColors } from '@/lib/colors';
import { BottomNav } from '@/components/BottomNav';
import { useNotifications } from '@/contexts/NotificationContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Banknote, Plus, Loader2, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

// ── Payment card ──────────────────────────────────────────────────────────────

function PaymentCard({
  payment,
  isAdmin,
  onDelete,
}: {
  payment: Payment;
  isAdmin?: boolean;
  onDelete?: (p: Payment) => void;
}) {
  const colors = getMemberColors(payment.family_name);
  const formatDate = (d: string) => {
    try { return format(parseISO(d), 'dd/MM/yyyy'); } catch { return d; }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      layout
    >
      <div className={`bg-card border-2 ${colors.border} rounded-2xl p-4 shadow-sm`}>
        <div className="flex items-center justify-between">
          {/* Name badge */}
          <div className="flex items-center gap-2">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl font-bold ${colors.bg} ${colors.text}`}
            >
              {payment.family_name.charAt(0)}
            </div>
            <div>
              <p className={`font-bold text-lg leading-tight ${colors.text}`}>
                {payment.family_name}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                📅 {formatDate(payment.date)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Amount */}
            <div className="text-right">
              <p className="text-2xl font-bold text-foreground">
                {Number(payment.amount).toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">دینار</p>
            </div>

            {/* Admin delete */}
            {isAdmin && onDelete && (
              <button
                onClick={() => onDelete(payment)}
                className="text-muted-foreground hover:text-destructive transition-colors p-1.5 rounded-lg hover:bg-destructive/10"
                title="سڕینەوە"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Add payment form ──────────────────────────────────────────────────────────

function AddPaymentDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (p: Payment) => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    family_name: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const [submitting, setSubmitting] = useState(false);

  const reset = () => setForm({ family_name: '', amount: '', date: new Date().toISOString().slice(0, 10) });

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.family_name || !form.amount || !form.date) {
      toast({ title: 'تکایە هەموو خانەکان پڕ بکەرەوە', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('payments')
        .insert({
          family_name: form.family_name,
          amount: Number(form.amount),
          date: form.date,
        })
        .select()
        .single();

      if (error) throw new Error(error.message);
      onAdded(data as Payment);
      toast({ title: '✅ پارەدانەکە تۆمارکرا' });
      handleClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'کێشەیەک روویدا';
      toast({ title: 'هەڵە', description: msg, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-sm mx-4 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-right text-lg">تۆمارکردنی پارەدان</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Family name */}
          <div className="space-y-1.5">
            <Label>ناوی خێزان *</Label>
            <Select
              value={form.family_name}
              onValueChange={(v) => setForm((f) => ({ ...f, family_name: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="کێ پارەی دا؟" />
              </SelectTrigger>
              <SelectContent>
                {MEMBERS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <Label htmlFor="amount">بڕی پارە (دینار) *</Label>
            <Input
              id="amount"
              type="number"
              min="0"
              placeholder="٠"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              required
            />
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-date">بەروار *</Label>
            <Input
              id="pay-date"
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              required
            />
          </div>

          <Button type="submit" className="w-full h-12 text-base rounded-xl" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin mr-2" />
                چاوەڕوانبە...
              </>
            ) : (
              'تۆمارکردن'
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function Payments() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<{ name: string; isAdmin: boolean } | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { clear } = useNotifications();
  const { toast } = useToast();

  // Auth guard
  useEffect(() => {
    const raw = localStorage.getItem('currentUser');
    if (!raw) { setLocation('/'); return; }
    setUser(JSON.parse(raw));
  }, [setLocation]);

  // Clear payment badge when user opens this page
  useEffect(() => {
    clear('payment');
  }, [clear]);

  // Fetch all payments
  const fetchPayments = useCallback(async () => {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setPayments(data as Payment[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('payments-page')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'payments' },
        (payload) => {
          setPayments((prev) => {
            const exists = prev.some((p) => p.id === (payload.new as Payment).id);
            if (exists) return prev;
            return [payload.new as Payment, ...prev];
          });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Admin: delete payment record
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('payments').delete().eq('id', deleteTarget.id);
      if (error) throw new Error(error.message);
      setPayments((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast({ title: '🗑️ پارەدانەکە سڕایەوە' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'کێشەیەک روویدا';
      toast({ title: 'هەڵە', description: msg, variant: 'destructive' });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  // Summary totals
  const totalByMember: Record<string, number> = {};
  for (const p of payments) {
    totalByMember[p.family_name] = (totalByMember[p.family_name] ?? 0) + Number(p.amount);
  }
  const grandTotal = Object.values(totalByMember).reduce((a, b) => a + b, 0);

  if (!user) return null;

  return (
    <div className="min-h-[100dvh] bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-md mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Banknote size={22} className="text-primary" />
            <span className="text-xl font-bold text-foreground">پارەدان</span>
          </div>
          <Button
            size="sm"
            className="rounded-full gap-1.5 h-9"
            onClick={() => setDialogOpen(true)}
          >
            <Plus size={16} />
            زیاد
          </Button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-6 space-y-6">
        {/* Summary card */}
        {!loading && payments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-primary/5 border border-primary/20 rounded-2xl p-4"
          >
            <p className="text-xs text-muted-foreground mb-2 font-medium">کۆی گشتی</p>
            <p className="text-3xl font-bold text-primary">
              {grandTotal.toLocaleString()} <span className="text-lg font-medium">دینار</span>
            </p>
            {/* Per-member totals */}
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(totalByMember).map(([name, total]) => {
                const colors = getMemberColors(name);
                return (
                  <span
                    key={name}
                    className={`text-xs font-medium px-2.5 py-1 rounded-full ${colors.bg} ${colors.text}`}
                  >
                    {name}: {total.toLocaleString()}
                  </span>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* List */}
        {loading ? (
          <div className="flex justify-center items-center pt-20">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : payments.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center pt-24 gap-4 text-center"
          >
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
              <Banknote size={36} className="text-muted-foreground" />
            </div>
            <p className="text-xl font-semibold text-foreground">هیچ پارەدانێک تۆمار نەکراوە</p>
            <p className="text-sm text-muted-foreground">دوگمەی "زیاد" بکە بۆ تۆمارکردنی پارەدان</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {payments.map((payment) => (
              <PaymentCard
                key={payment.id}
                payment={payment}
                isAdmin={user.isAdmin}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </main>

      <AddPaymentDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onAdded={(p) => {
          setPayments((prev) => {
            const exists = prev.some((x) => x.id === p.id);
            if (exists) return prev;
            return [p, ...prev];
          });
        }}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="max-w-sm mx-4 rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">دڵنیای لە سڕینەوە؟</AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              پارەدانی <strong>{deleteTarget?.family_name}</strong> بەرواری{' '}
              <strong>{deleteTarget?.date}</strong> دەسڕێتەوە. ئەم کردارە گەڕانەوەی نییە.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel className="rounded-xl flex-1">نەخێر</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-xl flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? <Loader2 size={16} className="animate-spin" /> : 'بەڵێ، بسڕەوە'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BottomNav />
    </div>
  );
}
