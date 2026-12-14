import React, { useEffect, useState } from 'react';
import { useLocation, Link } from 'wouter';
import { motion } from 'framer-motion';
import { useGetCurrentRotation, useGetRotationSchedule, getGetRotationScheduleQueryKey, getGetCurrentRotationQueryKey } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { getMemberColors } from '@/lib/colors';
import { BottomNav } from '@/components/BottomNav';
import { supabase } from '@/lib/supabase';
import { format, parseISO } from 'date-fns';
import { Settings, LogOut, Heart, Clock, CalendarDays, CalendarCheck, CalendarRange, ArrowRight, Eye } from 'lucide-react';

interface VisitLog {
  visit_time: string;
}

export default function Home() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<{ name: string; isAdmin: boolean } | null>(null);

  const [visitLogs, setVisitLogs] = useState<VisitLog[]>([]);
  const [loadingVisits, setLoadingVisits] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);

  useEffect(() => {
    const userData = localStorage.getItem('currentUser');
    if (!userData) {
      setLocation('/');
      return;
    }
    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);

    // تۆمارکردنی سەردان تەنها یەک جار لە هەر دانیشتنێکدا بۆ خودی ئەو کەسە
    const hasLoggedThisSession = sessionStorage.getItem('visited_logged');
    if (parsedUser && parsedUser.name && !hasLoggedThisSession) {
      void (async () => {
        const { error } = await supabase
          .from('member_visit_logs')
          .insert([{ member_name: parsedUser.name }]);
          if (error) {
            console.error('Error logging visit:', error);
            return;
          }
          sessionStorage.setItem('visited_logged', 'true');
      })().catch((err: unknown) => {
          console.error('Error logging visit:', err);
      });
    }
  }, [setLocation]);

  const { data: current, isLoading: currentLoading } = useGetCurrentRotation({
    query: { queryKey: getGetCurrentRotationQueryKey(), refetchInterval: 60000 }
  });

  const { data: schedule, isLoading: scheduleLoading } = useGetRotationSchedule(
    { count: 5 },
    { query: { queryKey: getGetRotationScheduleQueryKey({ count: 5 }) } }
  );

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    sessionStorage.removeItem('visited_logged');
    setLocation('/');
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    try {
      return format(parseISO(dateString), 'dd/MM/yyyy');
    } catch {
      return dateString;
    }
  };

  // هێنانی مێژووی 15 ڕۆژی ڕابردووی ئەندامێک بۆ ئەدمین
  const handleOpenStats = async (memberName: string) => {
    setSelectedMember(memberName);
    setLoadingVisits(true);

    try {
      const fifteenDaysAgo = new Date();
      fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

      const { data, error } = await supabase
        .from('member_visit_logs')
        .select('visit_time')
        .eq('member_name', memberName)
        .gte('visit_time', fifteenDaysAgo.toISOString())
        .order('visit_time', { ascending: false });

      if (error) {
        setVisitLogs([]);
      } else {
        setVisitLogs(data || []);
      }
    } catch (err) {
      console.error('Error fetching visit logs:', err);
      setVisitLogs([]);
    } finally {
      setLoadingVisits(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-[100dvh] w-full bg-background pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-md mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xl font-bold text-primary tracking-tight">نۆرەی کێیە</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-full">
              <span className="text-sm font-medium">{user.name}</span>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground hover:text-destructive" onClick={handleLogout}>
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-6 pt-8 space-y-8">

        {/* Admin Button */}
        {user.isAdmin && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <Link href="/admin" className="w-full flex items-center justify-center h-14 text-lg rounded-2xl border-2 border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 gap-3 transition-all hover:scale-[1.02] cursor-pointer">
              <Settings size={22} />
              <span className="font-medium">پانێلی بەڕێوەبردن</span>
            </Link>
          </motion.div>
        )}

        {/* Hero Card */}
        <section>
          {currentLoading || !current ? (
            <Skeleton className="w-full h-56 rounded-3xl" />
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <Card className={`overflow-hidden border-2 shadow-xl shadow-teal-900/5 ${getMemberColors(current.currentMember).border}`}>
                <CardContent className={`p-8 flex flex-col items-center justify-center text-center space-y-6 ${getMemberColors(current.currentMember).bg}`}>
                  <Badge variant="secondary" className="bg-background/60 backdrop-blur text-foreground px-4 py-1.5 text-sm rounded-full gap-2">
                    <Heart size={14} className="text-rose-500 fill-rose-500" />
                    ناسکە ئێستا لای 
                  </Badge>

                  <h2 className={`text-6xl font-bold ${getMemberColors(current.currentMember).text}`}>
                    {current.currentMember}
                  </h2>

                  <div className="w-full space-y-2">
                    <div className="flex justify-between text-sm font-medium opacity-80">
                      <span>تێپەڕی: {current.daysElapsed} ڕۆژ</span>
                      <span>ماوە: {current.daysRemaining} ڕۆژ</span>
                    </div>
                    <Progress 
                      value={(current.daysElapsed / current.turnDurationDays) * 100} 
                      className="h-3 rounded-full bg-background/40"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </section>

        {/* Info Grid */}
        <section>
          {currentLoading || !current ? (
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <InfoCard 
                icon={<ArrowRight size={20} className="text-secondary" />}
                label="نۆرەی داهاتوو"
                value={current.nextMember}
                valueClassName={getMemberColors(current.nextMember).text}
                delay={0.1}
              />
              <InfoCard 
                icon={<Clock size={20} className="text-rose-500" />}
                label="ڕۆژی ماوە"
                value={current.daysRemaining.toString()}
                delay={0.2}
              />
              <InfoCard 
                icon={<CalendarCheck size={20} className="text-emerald-600" />}
                label="بەرواری دەستپێک"
                value={formatDate(current.startDate)}
                valueClassName="text-lg"
                delay={0.3}
              />
              <InfoCard 
                icon={<CalendarRange size={20} className="text-indigo-500" />}
                label="‎ بەرواری ڕۆژێک پێش کۆتای"
                value={formatDate(current.endDate)}
                valueClassName="text-lg"
                delay={0.4}
              />
            </div>
          )}
        </section>

        {/* Upcoming Schedule */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-2">
            <CalendarDays size={20} className="text-muted-foreground" />
            <h3 className="text-xl font-bold text-foreground">داهاتووی نۆرە</h3>
          </div>

          <div className="space-y-3">
            {scheduleLoading || !schedule ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="w-full h-20 rounded-2xl" />
              ))
            ) : (
              schedule.map((slot, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className={`border-l-4 overflow-hidden rounded-2xl shadow-sm ${getMemberColors(slot.member).border}`}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold ${getMemberColors(slot.member).bg} ${getMemberColors(slot.member).text}`}>
                          {slot.member.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className={`text-lg font-bold ${getMemberColors(slot.member).text}`}>
                              {slot.member}
                            </p>

                            {user?.isAdmin && slot.member !== 'جواد' && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleOpenStats(slot.member)}
                              >
                                <Eye size={18} />
                              </Button>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {formatDate(slot.startDate)} تا {formatDate(slot.endDate)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* پۆپ-ئەپی کامێرای چاودێری (مێژووی 15 ڕۆژی ڕابردوو لەگەڵ AM/PM) */}
      {selectedMember && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background border border-border p-6 rounded-3xl shadow-xl w-full max-w-sm space-y-4 text-center max-h-[80vh] flex flex-col">
            <h3 className="text-lg font-bold">مێژووی سەردانەکانی {selectedMember} (١٥ ڕۆژی ڕابردوو)</h3>

            <div className="py-2 overflow-y-auto space-y-2 flex-1">
              {loadingVisits ? (
                <p className="text-muted-foreground">چاوەڕێ بە...</p>
              ) : visitLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">هیچ هاتنێک لەم ماوەیەدا تۆمار نەکراوە</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-primary mb-3">
                    کۆی گشتی سەردان: {visitLogs.length} جار
                  </p>
                  {visitLogs.map((log, idx) => {
                    const dateObj = new Date(log.visit_time);
                    const formattedDate = dateObj.toLocaleDateString('en-GB');
                    const formattedTime = dateObj.toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit',
                      hour12: true 
                    });

                    return (
                      <div key={idx} className="flex justify-between items-center bg-muted/50 px-4 py-2 rounded-xl text-sm">
                        <span className="font-medium">{formattedDate}</span>
                        <span className="text-muted-foreground">{formattedTime}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <Button 
              className="w-full rounded-xl mt-2" 
              onClick={() => setSelectedMember(null)}
            >
              داخستن
            </Button>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}

function InfoCard({ icon, label, value, valueClassName = '', delay = 0 }: { icon: React.ReactNode, label: string, value: string, valueClassName?: string, delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1, transition: { delay } }}>
      <Card className="h-full border-border/50 shadow-sm bg-card hover:bg-muted/30 transition-colors">
        <CardContent className="p-5 flex flex-col items-start space-y-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            {icon}
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium mb-1">{label}</p>
            <p className={`text-2xl font-bold text-foreground ${valueClassName}`}>{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
