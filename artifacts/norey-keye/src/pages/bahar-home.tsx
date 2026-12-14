import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  Clock,
  Eye,
  Heart,
  LogOut,
  Settings,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { getMemberColors } from "@/lib/colors";
import { supabase } from "@/lib/supabase";
import {
  getBaharCurrent,
  getBaharSchedule,
  type BaharRotationState,
  type RotationSlot,
} from "@/lib/bahar-api";

interface VisitLog {
  visit_time: string;
}

export default function BaharHome() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<{ name: string; isAdmin: boolean; realm?: string } | null>(null);
  const [current, setCurrent] = useState<BaharRotationState | null>(null);
  const [schedule, setSchedule] = useState<RotationSlot[]>([]);
  const [visitLogs, setVisitLogs] = useState<VisitLog[]>([]);
  const [visitError, setVisitError] = useState("");
  const [loadingVisits, setLoadingVisits] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [nextCurrent, nextSchedule] = await Promise.all([
        getBaharCurrent(),
        getBaharSchedule(),
      ]);
      setCurrent(nextCurrent);
      setSchedule(nextSchedule);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "نەتوانرا زانیارییەکان بهێنرێن");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem("currentUser");
    if (!raw) {
      setLocation("/");
      return;
    }
    const parsed = JSON.parse(raw);
    if (parsed.realm !== "bahar") {
      setLocation("/home");
      return;
    }
    if (
      !parsed.baharMemberSelected ||
      (parsed.name === "بەهار" && parsed.isAdmin && !parsed.baharAdminPasswordVerified)
    ) {
      localStorage.removeItem("currentUser");
      setLocation("/");
      return;
    }
    setUser(parsed);
    if (parsed.name && !sessionStorage.getItem("bahar_visited_logged")) {
      void (async () => {
        const { error: visitError } = await supabase
          .from("bahar_member_visit_logs")
          .insert([{ member_name: parsed.name }]);
        if (visitError) {
          console.error("Error logging Bahar visit:", visitError);
          return;
        }
        sessionStorage.setItem("bahar_visited_logged", "true");
      })().catch((visitError: unknown) => {
        console.error("Error logging Bahar visit:", visitError);
      });
    }
    void refresh();
    const interval = window.setInterval(() => void refresh(), 60_000);
    return () => window.clearInterval(interval);
  }, [refresh, setLocation]);

  const logout = () => {
    localStorage.removeItem("currentUser");
    sessionStorage.removeItem("bahar_visited_logged");
    setLocation("/");
  };

  const handleOpenStats = async (memberName: string) => {
    if (!user?.isAdmin) return;
    setSelectedMember(memberName);
    setLoadingVisits(true);
    setVisitError("");
    try {
      const fifteenDaysAgo = new Date();
      fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
      const { data, error: visitError } = await supabase
        .from("bahar_member_visit_logs")
        .select("visit_time")
        .eq("member_name", memberName)
        .gte("visit_time", fifteenDaysAgo.toISOString())
        .order("visit_time", { ascending: false });

      if (visitError) {
        setVisitLogs([]);
        setVisitError("نەتوانرا مێژووی سەردان بهێنرێت؛ تکایە ڕێکخستنی Supabase بپشکنە.");
      } else {
        setVisitLogs(data || []);
      }
    } catch (visitError) {
      console.error("Error fetching Bahar visit logs:", visitError);
      setVisitLogs([]);
      setVisitError("نەتوانرا مێژووی سەردان بهێنرێت؛ تکایە دووبارە هەوڵبدەوە.");
    } finally {
      setLoadingVisits(false);
    }
  };

  const formatDate = (value?: string) => {
    if (!value) return "";
    try {
      return format(parseISO(value), "dd/MM/yyyy");
    } catch {
      return value;
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-[100dvh] w-full bg-background pb-24" dir="rtl">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-md items-center justify-between px-6">
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-primary">نۆرەی کێیە</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5">
              <span className="text-sm font-medium">{user.name}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full text-muted-foreground hover:text-destructive"
              onClick={logout}
              aria-label="چوونە دەرەوە"
            >
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-8 px-6 pt-8">
        {user.isAdmin && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <Link
              href="/bahar/admin"
              className="flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-primary/20 bg-primary/5 text-lg text-primary transition-all hover:scale-[1.02] hover:bg-primary/10"
            >
              <Settings size={22} />
              <span className="font-medium">پانێلی بەڕێوەبردن</span>
            </Link>
          </motion.div>
        )}

        {error ? (
          <Card className="rounded-2xl border-destructive/30">
            <CardContent className="space-y-4 p-5 text-center">
              <p className="text-destructive">{error}</p>
              <Button onClick={() => void refresh()}>دووبارە هەوڵبدەوە</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <section>
              {loading || !current ? (
                <Skeleton className="h-56 w-full rounded-3xl" />
              ) : (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                  <Card className={`overflow-hidden border-2 shadow-xl shadow-teal-900/5 ${getMemberColors(current.currentMember).border}`}>
                    <CardContent className={`flex flex-col items-center justify-center space-y-6 p-8 text-center ${getMemberColors(current.currentMember).bg}`}>
                      <Badge
                        variant="secondary"
                        className="gap-2 rounded-full bg-background/60 px-4 py-1.5 text-sm text-foreground backdrop-blur"
                      >
                        <Heart size={14} className="fill-rose-500 text-rose-500" />
                        {current.careRecipient} ئێستا لای
                      </Badge>

                      <h1 className={`text-6xl font-bold ${getMemberColors(current.currentMember).text}`}>
                        {current.currentMember}
                      </h1>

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

            <section>
              {loading || !current ? (
                <div className="grid grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-28 rounded-2xl" />
                  ))}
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
                    label="بەرواری کۆتایی"
                    value={formatDate(current.endDate)}
                    valueClassName="text-lg"
                    delay={0.4}
                  />
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-2 px-2">
                <CalendarDays size={20} className="text-muted-foreground" />
                <h2 className="text-xl font-bold text-foreground">داهاتووی نۆرە</h2>
              </div>

              <div className="space-y-3">
                {loading ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 w-full rounded-2xl" />
                  ))
                ) : (
                  schedule.map((slot, index) => (
                    <motion.div
                      key={`${slot.turnIndex}-${slot.startDate}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className={`overflow-hidden rounded-2xl border-l-4 shadow-sm ${getMemberColors(slot.member).border}`}>
                        <CardContent className="flex items-center justify-between p-4">
                          <div className="flex items-center gap-4">
                            <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl font-bold ${getMemberColors(slot.member).bg} ${getMemberColors(slot.member).text}`}>
                              {slot.member.charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className={`text-lg font-bold ${getMemberColors(slot.member).text}`}>
                                  {slot.member}
                                </p>
                                {user.isAdmin && slot.member !== "بەهار" && (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    aria-label={`بینینی سەردانی ${slot.member}`}
                                    onClick={() => void handleOpenStats(slot.member)}
                                  >
                                    <Eye size={18} />
                                  </Button>
                                )}
                              </div>
                              <p className="mt-0.5 text-sm text-muted-foreground">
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
          </>
        )}
      </main>

      {selectedMember && user.isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[80vh] w-full max-w-sm flex-col space-y-4 rounded-3xl border border-border bg-background p-6 text-center shadow-xl">
            <h2 className="text-lg font-bold">
              مێژووی سەردانەکانی {selectedMember} (١٥ ڕۆژی ڕابردوو)
            </h2>

            <div className="flex-1 space-y-2 overflow-y-auto py-2">
              {loadingVisits ? (
                <p className="text-muted-foreground">چاوەڕێ بە...</p>
              ) : visitError ? (
                <p role="alert" className="text-sm text-destructive">{visitError}</p>
              ) : visitLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">هیچ هاتنێک لەم ماوەیەدا تۆمار نەکراوە</p>
              ) : (
                <div className="space-y-2">
                  <p className="mb-3 text-sm font-semibold text-primary">
                    کۆی گشتی سەردان: {visitLogs.length} جار
                  </p>
                  {visitLogs.map((log, index) => {
                    const date = new Date(log.visit_time);
                    return (
                      <div
                        key={`${log.visit_time}-${index}`}
                        className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-2 text-sm"
                      >
                        <span className="font-medium">{date.toLocaleDateString("en-GB")}</span>
                        <span className="text-muted-foreground">
                          {date.toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <Button className="mt-2 w-full rounded-xl" onClick={() => setSelectedMember(null)}>
              داخستن
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoCard({
  icon,
  label,
  value,
  valueClassName = "",
  delay = 0,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  valueClassName?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1, transition: { delay } }}
    >
      <Card className="h-full border-border/50 bg-card shadow-sm transition-colors hover:bg-muted/30">
        <CardContent className="flex flex-col items-start space-y-3 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            {icon}
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
            <p className={`text-2xl font-bold text-foreground ${valueClassName}`}>{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}