import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { useVerifyAdmin } from '@workspace/api-client-react';
import { getMemberColors } from '@/lib/colors';
import { getBaharSettings, verifyBaharAdmin } from '@/lib/bahar-api';
import { ArrowRight, Loader2, KeyRound } from 'lucide-react';

const MEMBERS = ['جواد', 'ژیان', 'حەیران', 'جەیران', 'جەمال'];
const BAHAR_ADMIN_NAME = 'بەهار';

export default function Welcome() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<'sections' | 'jawad' | 'bahar'>('sections');
  const [selectedAuth, setSelectedAuth] = useState<'jawad' | 'bahar' | null>(null);
  const [baharMembers, setBaharMembers] = useState<string[]>([]);
  const [baharAdminAuthOpen, setBaharAdminAuthOpen] = useState(false);
  const [baharAdminPassword, setBaharAdminPassword] = useState('');
  const [baharAdminError, setBaharAdminError] = useState('');
  const [baharAdminSubmitting, setBaharAdminSubmitting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [baharSubmitting, setBaharSubmitting] = useState(false);

  const verifyAdmin = useVerifyAdmin();

  // لێرەدا پشکنین دەکەین: ئەگەر پێشتر ناو هەبوو، ڕاستەوخۆ بچۆرە هۆم و welcome مەبینە
  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (user) {
      const parsed = JSON.parse(user);
      if (
        parsed.realm === 'bahar' &&
        (!parsed.baharMemberSelected ||
          (parsed.name === BAHAR_ADMIN_NAME && !parsed.baharAdminPasswordVerified))
      ) {
        localStorage.removeItem('currentUser');
        return;
      }
      setLocation(parsed.realm === 'bahar' ? '/bahar/home' : '/home');
    }
  }, [setLocation]);

  const handleMemberClick = (name: string) => {
    if (name === 'جواد') {
      setSelectedAuth('jawad');
      setError('');
      setPassword('');
    } else {
      localStorage.setItem('currentUser', JSON.stringify({ name, isAdmin: false }));
      setLocation('/home');
    }
  };

  const handleBaharMemberClick = (name: string) => {
    if (name === BAHAR_ADMIN_NAME) {
      setBaharAdminPassword('');
      setBaharAdminError('');
      setBaharAdminAuthOpen(true);
      return;
    }
    localStorage.setItem('currentUser', JSON.stringify({
      name,
      isAdmin: false,
      realm: 'bahar',
      baharMemberSelected: true,
    }));
    setLocation('/bahar/home');
  };

  const handleBaharAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!baharAdminPassword) return;

    setBaharAdminSubmitting(true);
    setBaharAdminError('');
    try {
      const result = await verifyBaharAdmin(baharAdminPassword);
      if (!result.success || !result.isAdmin) {
        throw new Error('پاسوۆردی بەڕێوەبەری بەهار هەڵەیە');
      }
      localStorage.setItem('currentUser', JSON.stringify({
        name: BAHAR_ADMIN_NAME,
        isAdmin: true,
        realm: 'bahar',
        baharMemberSelected: true,
        baharAdminPasswordVerified: true,
      }));
      setBaharAdminPassword('');
      setBaharAdminAuthOpen(false);
      setLocation('/bahar/home');
    } catch (err) {
      setBaharAdminError(err instanceof Error ? err.message : 'پاسوۆردی بەڕێوەبەری بەهار هەڵەیە');
    } finally {
      setBaharAdminSubmitting(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    if (selectedAuth === 'jawad') {
      verifyAdmin.mutate(
        { data: { password } },
        {
          onSuccess: (data) => {
            if (data.success && data.isAdmin) {
              localStorage.setItem('currentUser', JSON.stringify({ name: 'جواد', isAdmin: true }));
              setLocation('/home');
            } else {
              setError('وشەی نهێنی هەڵەیە. تکایە دووبارە هەوڵبدەوە');
            }
          },
          onError: (err: any) => {
            setError(err?.data?.error || 'وشەی نهێنی هەڵەیە. تکایە دووبارە هەوڵبدەوە');
          }
        }
      );
      return;
    }

    try {
      setBaharSubmitting(true);
      const response = await fetch('/api/auth/bahar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'وشەی نهێنی بەهار هەڵەیە');
      }
      const settings = await getBaharSettings();
      const configuredMembers = [...new Set(settings.memberOrder.map((member) => member.trim()).filter(Boolean))];
      setBaharMembers(
        configuredMembers.includes(BAHAR_ADMIN_NAME)
          ? configuredMembers
          : [BAHAR_ADMIN_NAME, ...configuredMembers],
      );
      setPassword('');
      setSelectedAuth(null);
      setStep('bahar');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'وشەی نهێنی بەهار هەڵەیە');
    } finally {
      setBaharSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm flex flex-col items-center space-y-8"
      >
        <div className="text-center space-y-3">
          <h1 className="text-4xl md:text-5xl font-bold text-primary tracking-tight">
            {step === 'sections'
              ? 'یەکێک لە بەشەکان هەڵبژێرە'
              : step === 'jawad'
                ? 'ناوی خۆت هەڵبژێرە'
                : 'ناوی چاودێر هەڵبژێرە'}
          </h1>
          <p className="text-xl text-muted-foreground font-medium">
            {step === 'sections'
              ? 'بەشی نۆرەی جواد یان بەشی جیاوازی بەهار بکەرەوە'
              : step === 'jawad'
                ? 'تەنها لەسەر ناوی خۆت کلیک بکە'
                : 'پاسوۆردەکە دروست بوو؛ ناوی خۆت هەڵبژێرە'}
          </p>
        </div>

        <div className="w-full space-y-4">
          {step === 'sections' ? (
            <>
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-16 w-full rounded-2xl border-2 bg-teal-50 text-2xl text-teal-800 transition-all hover:scale-[1.02] hover:opacity-90 active:scale-95"
                  onClick={() => setStep('jawad')}
                >
                  ١ ـ جواد
                </Button>
              </motion.div>
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-16 w-full rounded-2xl border-2 bg-amber-50 text-2xl text-amber-800 transition-all hover:scale-[1.02] hover:opacity-90 active:scale-95"
                  onClick={() => {
                    setSelectedAuth('bahar');
                    setPassword('');
                    setError('');
                  }}
                >
                  ٢ ـ بەهار
                </Button>
              </motion.div>
            </>
          ) : step === 'jawad' ? (
            <>
              <Button type="button" variant="ghost" className="w-full justify-start" onClick={() => setStep('sections')}>
                <ArrowRight size={18} /> گەڕانەوە بۆ هەڵبژاردنی بەش
              </Button>
              {MEMBERS.map((member, i) => {
                const colors = getMemberColors(member);
                return (
                  <motion.div
                    key={member}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Button
                      variant="outline"
                      size="lg"
                      className={`h-16 w-full rounded-2xl border-2 text-2xl transition-all hover:scale-[1.02] hover:opacity-90 active:scale-95 ${colors.bg} ${colors.text} ${colors.border}`}
                      onClick={() => handleMemberClick(member)}
                    >
                      {member}
                    </Button>
                  </motion.div>
                );
              })}
            </>
          ) : (
            <>
              <Button type="button" variant="ghost" className="w-full justify-start" onClick={() => setStep('sections')}>
                <ArrowRight size={18} /> گەڕانەوە بۆ هەڵبژاردنی بەش
              </Button>
              {baharMembers.map((member, i) => {
                const colors = getMemberColors(member);
                return (
                  <motion.div
                    key={member}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Button
                      variant="outline"
                      size="lg"
                      className={`h-16 w-full rounded-2xl border-2 text-2xl transition-all hover:scale-[1.02] hover:opacity-90 active:scale-95 ${colors.bg} ${colors.text} ${colors.border}`}
                      onClick={() => handleBaharMemberClick(member)}
                    >
                      {member}
                      {member === BAHAR_ADMIN_NAME && (
                        <span className="mr-2 rounded-full bg-background/70 px-2 py-0.5 text-xs font-medium">
                          بەڕێوەبەر
                        </span>
                      )}
                    </Button>
                  </motion.div>
                );
              })}
            </>
          )}
        </div>
      </motion.div>

      <Sheet open={selectedAuth !== null} onOpenChange={(open) => !open && setSelectedAuth(null)}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-10">
          <SheetHeader className="text-right space-y-4 pt-4">
            <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mx-auto mb-2 text-teal-700">
              <KeyRound size={24} />
            </div>
            <SheetTitle className="text-2xl font-bold text-center">
              چوونە ژوورەوەی {selectedAuth === 'bahar' ? 'بەهار' : 'جواد'}
            </SheetTitle>
            <SheetDescription className="text-center text-lg">
              تکایە پاسوۆردی تایبەتی {selectedAuth === 'bahar' ? 'بەهار' : 'جواد'} بنووسە.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleAuthSubmit} className="mt-8 space-y-6">
            <div className="space-y-2">
              <Input
                type="password"
                placeholder="پاسوۆرد"
                className="h-14 text-center text-xl rounded-xl"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                aria-label={`پاسوۆردی ${selectedAuth === 'bahar' ? 'بەهار' : 'جواد'}`}
                autoFocus
              />
              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="text-destructive text-sm font-medium text-center"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <SheetFooter>
              <Button
                type="submit"
                size="lg"
                className="w-full h-14 text-xl rounded-xl"
                disabled={verifyAdmin.isPending || baharSubmitting}
              >
                {verifyAdmin.isPending || baharSubmitting
                  ? <Loader2 className="animate-spin" />
                  : 'چوونە ژوورەوە'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <Sheet
        open={baharAdminAuthOpen}
        onOpenChange={(open) => {
          setBaharAdminAuthOpen(open);
          if (!open) {
            setBaharAdminPassword('');
            setBaharAdminError('');
          }
        }}
      >
        <SheetContent side="bottom" className="rounded-t-3xl pb-10">
          <SheetHeader className="space-y-4 pt-4 text-right">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <KeyRound size={24} />
            </div>
            <SheetTitle className="text-center text-2xl font-bold">
              چوونە ژوورەوەی بەڕێوەبەری بەهار
            </SheetTitle>
            <SheetDescription className="text-center text-lg">
              پاسوۆردێکی جیاواز لە پاسوۆردی چوونەژوورەوەی بەهار بنووسە.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleBaharAdminAuthSubmit} className="mt-8 space-y-6">
            <div className="space-y-2">
              <Input
                type="password"
                placeholder="پاسوۆردی بەڕێوەبەر"
                className="h-14 rounded-xl text-center text-xl"
                value={baharAdminPassword}
                onChange={(event) => setBaharAdminPassword(event.target.value)}
                autoComplete="current-password"
                aria-label="پاسوۆردی بەڕێوەبەری بەهار"
                autoFocus
              />
              <AnimatePresence>
                {baharAdminError && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="text-center text-sm font-medium text-destructive"
                  >
                    {baharAdminError}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <SheetFooter>
              <Button
                type="submit"
                size="lg"
                className="h-14 w-full rounded-xl text-xl"
                disabled={baharAdminSubmitting}
              >
                {baharAdminSubmitting
                  ? <Loader2 className="animate-spin" />
                  : 'چوونە ژوورەوە'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
