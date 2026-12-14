import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase, uploadReceipt, MEMBERS, type Medicine } from '@/lib/supabase';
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
import { Pill, Plus, X, Loader2, ImageOff, Receipt, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

// ── Full-screen image viewer ──────────────────────────────────────────────────

function ImageViewer({
  url,
  onClose,
}: {
  url: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <button
          className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 transition-colors z-10"
          onClick={onClose}
        >
          <X size={22} />
        </button>
        <motion.img
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.85, opacity: 0 }}
          src={url}
          alt="وێنەی پسوولە"
          className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />
      </motion.div>
    </AnimatePresence>
  );
}

// ── Medicine card ─────────────────────────────────────────────────────────────

function MedicineCard({
  medicine,
  onImageClick,
  isAdmin,
  onDelete,
}: {
  medicine: Medicine;
  onImageClick: (url: string) => void;
  isAdmin?: boolean;
  onDelete?: (m: Medicine) => void;
}) {
  const colors = getMemberColors(medicine.buyer);
  const formatDate = (d: string) => {
    try { return format(parseISO(d), 'dd/MM/yyyy'); } catch { return d; }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      layout
    >
      <div className="bg-card border border-border/60 rounded-2xl overflow-hidden shadow-sm">
        {/* Receipt image */}
        {medicine.receipt_url ? (
          <button
            className="w-full h-40 overflow-hidden bg-muted block"
            onClick={() => onImageClick(medicine.receipt_url!)}
          >
            <img
              src={medicine.receipt_url}
              alt="پسوولە"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          </button>
        ) : (
          <div className="w-full h-24 bg-muted/50 flex items-center justify-center">
            <ImageOff size={28} className="text-muted-foreground/40" />
          </div>
        )}

        {/* Card content */}
        <div className="p-4 space-y-3">
          {/* Medicine name + admin delete */}
          <div className="flex items-center gap-2">
            <span className="text-lg">💊</span>
            <span className="text-lg font-bold text-foreground leading-tight flex-1">
              {medicine.medicine_name}
            </span>
            {isAdmin && onDelete && (
              <button
                onClick={() => onDelete(medicine)}
                className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded-lg hover:bg-destructive/10"
                title="سڕینەوە"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Buyer */}
            <div className="flex items-center gap-1.5">
              <span className="text-base">👤</span>
              <span
                className={`text-sm font-semibold px-2 py-0.5 rounded-full ${colors.bg} ${colors.text}`}
              >
                {medicine.buyer}
              </span>
            </div>

            {/* Amount */}
            <div className="flex items-center gap-1.5">
              <span className="text-base">💰</span>
              <span className="text-sm font-medium text-foreground">
                {Number(medicine.amount_paid).toLocaleString()} دینار
              </span>
            </div>
          </div>

          {/* Date */}
          <div className="flex items-center gap-1.5 pt-1 border-t border-border/40">
            <span className="text-base">📅</span>
            <span className="text-sm text-muted-foreground">
              {formatDate(medicine.purchase_date)}
            </span>
            {medicine.receipt_url && (
              <button
                className="mr-auto flex items-center gap-1 text-xs text-primary hover:underline"
                onClick={() => onImageClick(medicine.receipt_url!)}
              >
                <Receipt size={13} />
                <span>پسوولە</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Add medicine form ─────────────────────────────────────────────────────────

function AddMedicineDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (m: Medicine) => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    medicine_name: '',
    buyer: '',
    amount_paid: '',
    purchase_date: new Date().toISOString().slice(0, 10),
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setForm({
      medicine_name: '',
      buyer: '',
      amount_paid: '',
      purchase_date: new Date().toISOString().slice(0, 10),
    });
    setFile(null);
    setPreview(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    if (f) {
      const url = URL.createObjectURL(f);
      setPreview(url);
    } else {
      setPreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.medicine_name.trim() || !form.buyer || !form.amount_paid || !form.purchase_date) {
      toast({ title: 'تکایە هەموو خانەکان پڕ بکەرەوە', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      let receipt_url: string | null = null;
      if (file) {
        receipt_url = await uploadReceipt(file);
      }

      const { data, error } = await supabase
        .from('medicines')
        .insert({
          medicine_name: form.medicine_name.trim(),
          buyer: form.buyer,
          amount_paid: Number(form.amount_paid),
          purchase_date: form.purchase_date,
          receipt_url,
        })
        .select()
        .single();

      if (error) throw new Error(error.message);

      onAdded(data as Medicine);
      toast({ title: '✅ حەپەکە زیاد کرا' });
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
          <DialogTitle className="text-right text-lg">زیادکردنی حەپ</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Medicine name */}
          <div className="space-y-1.5">
            <Label htmlFor="medicine_name">ناوی حەپ *</Label>
            <Input
              id="medicine_name"
              placeholder="ناوی حەپ بنووسە"
              value={form.medicine_name}
              onChange={(e) => setForm((f) => ({ ...f, medicine_name: e.target.value }))}
              required
            />
          </div>

          {/* Buyer */}
          <div className="space-y-1.5">
            <Label>کڕیار *</Label>
            <Select
              value={form.buyer}
              onValueChange={(v) => setForm((f) => ({ ...f, buyer: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="کێ کڕی؟" />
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
            <Label htmlFor="amount_paid">بڕی پارە (دینار) *</Label>
            <Input
              id="amount_paid"
              type="number"
              min="0"
              placeholder="٠"
              value={form.amount_paid}
              onChange={(e) => setForm((f) => ({ ...f, amount_paid: e.target.value }))}
              required
            />
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="purchase_date">بەرواری کڕین *</Label>
            <Input
              id="purchase_date"
              type="date"
              value={form.purchase_date}
              onChange={(e) => setForm((f) => ({ ...f, purchase_date: e.target.value }))}
              required
            />
          </div>

          {/* Receipt image */}
          <div className="space-y-1.5">
            <Label htmlFor="receipt">وێنەی پسوولە</Label>
            {preview ? (
              <div className="relative">
                <img
                  src={preview}
                  alt="preview"
                  className="w-full h-32 object-cover rounded-xl border border-border"
                />
                <button
                  type="button"
                  className="absolute top-2 left-2 bg-black/50 text-white rounded-full p-1"
                  onClick={() => { setFile(null); setPreview(null); }}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <label
                htmlFor="receipt"
                className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/40 transition-colors"
              >
                <Receipt size={22} className="text-muted-foreground mb-1" />
                <span className="text-xs text-muted-foreground">دووکلیک بکە بۆ هەڵگرتنی وێنە</span>
                <Input
                  id="receipt"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFile}
                />
              </label>
            )}
          </div>

          <Button type="submit" className="w-full h-12 text-base rounded-xl" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin mr-2" />
                چاوەڕوانبە...
              </>
            ) : (
              'زیادکردن'
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function Medicines() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<{ name: string; isAdmin: boolean } | null>(null);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null);
  const [deleting, setDeleting] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const { clear } = useNotifications();
  const { toast } = useToast();

  // Auth guard
  useEffect(() => {
    const raw = localStorage.getItem('currentUser');
    if (!raw) { setLocation('/'); return; }
    setUser(JSON.parse(raw));
  }, [setLocation]);

  // Clear medicine badge when user opens this page
  useEffect(() => {
    clear('medicine');
  }, [clear]);

  // Fetch all medicines
  const fetchMedicines = useCallback(async () => {
    const { data, error } = await supabase
      .from('medicines')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setMedicines(data as Medicine[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('medicines-page')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'medicines' },
        (payload) => {
          setMedicines((prev) => {
            const exists = prev.some((m) => m.id === (payload.new as Medicine).id);
            if (exists) return prev;
            return [payload.new as Medicine, ...prev];
          });
        }
      )
      .subscribe();

    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Admin: delete medicine + receipt from storage
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      // Remove receipt image from Supabase Storage if present
      if (deleteTarget.receipt_url) {
        const parts = deleteTarget.receipt_url.split('/receipts/');
        if (parts[1]) {
          await supabase.storage.from('receipts').remove([parts[1]]);
        }
      }
      const { error } = await supabase.from('medicines').delete().eq('id', deleteTarget.id);
      if (error) throw new Error(error.message);
      setMedicines((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      toast({ title: '🗑️ حەپەکە سڕایەوە' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'کێشەیەک روویدا';
      toast({ title: 'هەڵە', description: msg, variant: 'destructive' });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-[100dvh] bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-md mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pill size={22} className="text-primary" />
            <span className="text-xl font-bold text-foreground">حەپەکان</span>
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

      <main className="max-w-md mx-auto px-4 pt-6">
        {loading ? (
          <div className="flex justify-center items-center pt-20">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : medicines.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center pt-24 gap-4 text-center"
          >
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
              <Pill size={36} className="text-muted-foreground" />
            </div>
            <p className="text-xl font-semibold text-foreground">هیچ حەپێک تۆمار نەکراوە</p>
            <p className="text-sm text-muted-foreground">دوگمەی "زیاد" بکە بۆ زیادکردنی حەپ</p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {medicines.map((medicine) => (
              <MedicineCard
                key={medicine.id}
                medicine={medicine}
                onImageClick={setViewerUrl}
                isAdmin={user.isAdmin}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </main>

      {/* Add dialog */}
      <AddMedicineDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onAdded={(m) => {
          setMedicines((prev) => {
            const exists = prev.some((x) => x.id === m.id);
            if (exists) return prev;
            return [m, ...prev];
          });
        }}
      />

      {/* Full-screen image viewer */}
      {viewerUrl && (
        <ImageViewer url={viewerUrl} onClose={() => setViewerUrl(null)} />
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="max-w-sm mx-4 rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">دڵنیای لە سڕینەوە؟</AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              حەپی <strong>{deleteTarget?.medicine_name}</strong> و وێنەی پسوولەکەی دەسڕێتەوە. ئەم کردارە گەڕانەوەی نییە.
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
