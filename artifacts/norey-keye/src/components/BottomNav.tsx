import { Link, useLocation } from 'wouter';
import { Home, Pill, Banknote } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNotifications } from '@/contexts/NotificationContext';

const NAV_ITEMS = [
  { href: '/home',    label: 'ماڵەوە',  icon: Home,     badge: null as 'medicine' | 'payment' | null },
  { href: '/hapakan', label: 'حەپەکان', icon: Pill,     badge: 'medicine' as const },
  { href: '/paredan', label: 'پارەدان', icon: Banknote, badge: 'payment'  as const },
];

export function BottomNav() {
  const [location] = useLocation();
  const { counts } = useNotifications();

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-background/90 backdrop-blur-md border-t border-border">
      <div className="max-w-md mx-auto flex items-center justify-around h-16 px-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon, badge }) => {
          const active = location === href;
          const count = badge ? counts[badge] : 0;

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-1 flex-1 py-2 rounded-xl transition-all duration-200',
                active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {/* Icon with optional badge */}
              <div className="relative">
                <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
                {count > 0 && (
                  <span className="absolute -top-1.5 -left-1.5 min-w-[16px] h-4 px-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                    {count > 9 ? '9+' : count}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
