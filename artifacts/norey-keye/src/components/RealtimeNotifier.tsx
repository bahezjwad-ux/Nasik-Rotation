import { useEffect, useRef } from 'react';
import { supabase, type Medicine, type Payment } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { useNotifications } from '@/contexts/NotificationContext';

/**
 * Mounts once in the app root.
 * Subscribes to Supabase Realtime INSERT events for medicines and payments,
 * shows toast notifications, and increments the notification badge counts.
 */
export function RealtimeNotifier() {
  const { toast } = useToast();
  const { increment } = useNotifications();
  // Track IDs the current user inserted — skip notifications for own inserts
  const selfInserts = useRef<Set<string>>(new Set());

  useEffect(() => {
    const channel = supabase
      .channel('global-notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'medicines' },
        (payload) => {
          const rec = payload.new as Medicine;
          if (selfInserts.current.has(rec.id)) {
            selfInserts.current.delete(rec.id);
            return;
          }
          increment('medicine');
          toast({
            title: '💊 حەپی نوێ زیاد کرا',
            description: `${rec.buyer} کڕی: ${rec.medicine_name} — ${Number(rec.amount_paid).toLocaleString()} دینار`,
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'payments' },
        (payload) => {
          const rec = payload.new as Payment;
          if (selfInserts.current.has(rec.id)) {
            selfInserts.current.delete(rec.id);
            return;
          }
          increment('payment');
          toast({
            title: '💰 پارەدانی نوێ تۆمارکرا',
            description: `${rec.family_name} — ${Number(rec.amount).toLocaleString()} دینار`,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast, increment]);

  return null;
}
