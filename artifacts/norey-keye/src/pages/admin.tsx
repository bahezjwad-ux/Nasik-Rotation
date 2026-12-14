import React, { useEffect, useState, useRef } from 'react';
import { useLocation, Link } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useGetRotationSettings, useUpdateRotationSettings } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { getMemberColors } from '@/lib/colors';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Save, KeyRound, ChevronUp, ChevronDown, Calendar, Clock } from 'lucide-react';

export default function Admin() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<{ name: string; isAdmin: boolean } | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const userData = localStorage.getItem('currentUser');
    if (!userData) {
      setLocation('/');
      return;
    }
    const parsed = JSON.parse(userData);
    if (!parsed.isAdmin) {
      setLocation('/home');
      return;
    }
    setUser(parsed);
  }, [setLocation]);

  const { data: settings, isLoading } = useGetRotationSettings();
  const updateSettings = useUpdateRotationSettings();

  const [startDate, setStartDate] = useState('');
  const [turnDurationDays, setTurnDurationDays] = useState('');
  const [memberOrder, setMemberOrder] = useState<string[]>([]);
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const initialized = useRef(false);

  useEffect(() => {
    if (settings && !initialized.current) {
      setStartDate(settings.startDate);
      setTurnDurationDays(settings.turnDurationDays.toString());
      setMemberOrder(settings.memberOrder);
      initialized.current = true;
    }
  }, [settings]);

  const moveMember = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...memberOrder];
    if (direction === 'up' && index > 0) {
      [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    } else if (direction === 'down' && index < newOrder.length - 1) {
      [newOrder[index + 1], newOrder[index]] = [newOrder[index], newOrder[index + 1]];
    }
    setMemberOrder(newOrder);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassword) {
      setError('تکایە وشەی نهێنی بنووسە');
      return;
    }
    
    updateSettings.mutate(
      {
        data: {
          startDate,
          turnDurationDays: parseInt(turnDurationDays, 10),
          memberOrder,
          adminPassword
        }
      },
      {
        onSuccess: () => {
          toast({
            title: "سەرکەوتوو بوو",
            description: "تنظیمات نوێکرایەوە",
          });
          setAdminPassword('');
          setError('');
          setTimeout(() => setLocation('/home'), 1000);
        },
        onError: (err: any) => {
          setError(err?.data?.error || 'وشەی نهێنی هەڵەیە یان کێشەیەک ڕوویدا');
          toast({
            variant: "destructive",
            title: "هەڵە",
            description: err?.data?.error || 'وشەی نهێنی هەڵەیە',
          });
        }
      }
    );
  };

  if (!user) return null;

  return (
    <div className="min-h-[100dvh] w-full bg-background pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-md mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/home" className="flex items-center justify-center h-10 w-10 rounded-full hover:bg-muted/80 transition-colors cursor-pointer text-foreground">
              <ArrowRight size={24} />
            </Link>
            <span className="text-xl font-bold text-foreground">پانێلی بەڕێوەبردن</span>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-6 pt-8 space-y-6">
        {isLoading || !settings ? (
          <div className="space-y-4">
            <Skeleton className="w-full h-24 rounded-2xl" />
            <Skeleton className="w-full h-96 rounded-2xl" />
          </div>
        ) : (
          <motion.form 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            onSubmit={handleSubmit}
            className="space-y-8"
          >
            {/* General Settings */}
            <Card className="border-2 shadow-sm rounded-3xl overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="text-lg">ڕێکخستنە گشتییەکان</CardTitle>
                <CardDescription>بەرواری دەستپێک و ماوەی نۆرە دیاری بکە</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-3">
                  <Label htmlFor="startDate" className="text-base font-semibold flex items-center gap-2">
                    <Calendar size={18} className="text-primary" /> بەرواری دەستپێک
                  </Label>
                  <Input 
                    id="startDate" 
                    type="date" 
                    value={startDate} 
                    onChange={(e) => setStartDate(e.target.value)} 
                    className="h-12 text-lg rounded-xl"
                  />
                </div>
                
                <div className="space-y-3">
                  <Label htmlFor="duration" className="text-base font-semibold flex items-center gap-2">
                    <Clock size={18} className="text-primary" /> ماوەی نۆرە (بە ڕۆژ)
                  </Label>
                  <Input 
                    id="duration" 
                    type="number" 
                    min="1"
                    value={turnDurationDays} 
                    onChange={(e) => setTurnDurationDays(e.target.value)} 
                    className="h-12 text-lg rounded-xl"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Member Order */}
            <Card className="border-2 shadow-sm rounded-3xl overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="text-lg">ڕیزبەندی ئەندامەکان</CardTitle>
                <CardDescription>ڕیزبەندی نۆرەی خێزانەکە دیاری بکە</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  <AnimatePresence>
                    {memberOrder.map((member, index) => {
                      const colors = getMemberColors(member);
                      const isDragging = dragIndex === index;
                      return (
                        <motion.div 
                          key={member}
                          layout
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: isDragging ? 0.5 : 1, scale: 1 }}
                          draggable
                          onDragStart={() => setDragIndex(index)}
                          onDragEnd={() => setDragIndex(null)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (dragIndex === null || dragIndex === index) return;
                            const newOrder = [...memberOrder];
                            const [moved] = newOrder.splice(dragIndex, 1);
                            newOrder.splice(index, 0, moved);
                            setMemberOrder(newOrder);
                            setDragIndex(null);
                          }}
                          className={`flex items-center justify-between p-3 rounded-2xl border-2 cursor-grab active:cursor-grabbing ${colors.border} ${colors.bg}`}
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex flex-col items-center justify-center text-muted-foreground bg-background/50 rounded-lg p-1">
                              <Button 
                                type="button" 
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6 rounded-md hover:bg-background/80" 
                                onClick={() => moveMember(index, 'up')}
                                disabled={index === 0}
                              >
                                <ChevronUp size={16} />
                              </Button>
                              <Button 
                                type="button" 
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6 rounded-md hover:bg-background/80" 
                                onClick={() => moveMember(index, 'down')}
                                disabled={index === memberOrder.length - 1}
                              >
                                <ChevronDown size={16} />
                              </Button>
                            </div>
                            <span className={`text-xl font-bold ${colors.text}`}>{member}</span>
                          </div>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-background/50 font-bold ${colors.text}`}>
                            {index + 1}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </CardContent>
            </Card>

            {/* Confirmation */}
            <Card className="border-2 border-destructive/20 shadow-sm rounded-3xl overflow-hidden">
              <CardContent className="p-6 space-y-6">
                <div className="space-y-3">
                  <Label htmlFor="adminPassword" className="text-base font-semibold text-destructive flex items-center gap-2">
                    <KeyRound size={18} /> وشەی نهێنی بەڕێوەبەر
                  </Label>
                  <Input 
                    id="adminPassword" 
                    type="password" 
                    placeholder="وشەی نهێنی بنووسە بۆ پاشەکەوتکردن"
                    value={adminPassword} 
                    onChange={(e) => {
                      setAdminPassword(e.target.value);
                      setError('');
                    }} 
                    className="h-12 text-lg rounded-xl focus-visible:ring-destructive"
                  />
                  {error && <p className="text-destructive text-sm font-medium">{error}</p>}
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-14 text-lg rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                  disabled={updateSettings.isPending}
                >
                  {updateSettings.isPending ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: "linear", duration: 1 }}>
                      <Clock size={20} />
                    </motion.div>
                  ) : (
                    <Save size={20} />
                  )}
                  پاشەکەوت بکە
                </Button>
              </CardContent>
            </Card>

          </motion.form>
        )}
      </main>
    </div>
  );
}