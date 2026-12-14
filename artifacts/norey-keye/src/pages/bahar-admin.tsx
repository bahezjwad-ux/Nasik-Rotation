import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, ChevronDown, ChevronUp, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getBaharSettings, saveBaharSettings } from "@/lib/bahar-api";

export default function BaharAdmin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [turnDurationDays, setTurnDurationDays] = useState("15");
  const [careRecipient, setCareRecipient] = useState("ئامینە");
  const [memberOrder, setMemberOrder] = useState<string[]>([]);
  const [newMember, setNewMember] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const raw = localStorage.getItem("currentUser");
    if (!raw) {
      setLocation("/");
      return;
    }
    const user = JSON.parse(raw);
    if (
      user.realm === "bahar" &&
      (!user.baharMemberSelected ||
        (user.name === "بەهار" && user.isAdmin && !user.baharAdminPasswordVerified))
    ) {
      localStorage.removeItem("currentUser");
      setLocation("/");
      return;
    }
    if (user.realm !== "bahar" || !user.isAdmin) {
      setLocation(user.realm === "bahar" ? "/bahar/home" : "/home");
      return;
    }
    getBaharSettings()
      .then((settings) => {
        setStartDate(settings.startDate);
        setTurnDurationDays(String(settings.turnDurationDays));
        setCareRecipient(settings.careRecipient);
        setMemberOrder(settings.memberOrder);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "نەتوانرا ڕێکخستنەکان بهێنرێن");
      })
      .finally(() => setLoading(false));
  }, [setLocation]);

  const moveMember = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= memberOrder.length) return;
    const next = [...memberOrder];
    [next[index], next[target]] = [next[target], next[index]];
    setMemberOrder(next);
  };

  const addMember = () => {
    const name = newMember.trim();
    if (!name || memberOrder.includes(name)) return;
    setMemberOrder((members) => [...members, name]);
    setNewMember("");
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!password) {
      setError("پاسوۆردی تایبەتی بەڕێوەبەری بەهار بنووسە بۆ پاشەکەوتکردن");
      return;
    }
    setSaving(true);
    try {
      await saveBaharSettings({
        startDate,
        turnDurationDays: Number(turnDurationDays),
        memberOrder,
        careRecipient,
        password,
      });
      setPassword("");
      toast({ title: "ڕێکخستنەکانی بەهار پاشەکەوت کران" });
      setTimeout(() => setLocation("/bahar/home"), 700);
    } catch (err) {
      const message = err instanceof Error ? err.message : "پاشەکەوتکردن سەرکەوتوو نەبوو";
      setError(message);
      toast({ title: "هەڵە", description: message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background pb-12" dir="rtl">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-md items-center gap-3 px-6">
          <Link href="/bahar/home" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted">
            <ArrowRight size={22} />
          </Link>
          <span className="text-xl font-bold">ڕێکخستنی نۆرەی بەهار</span>
        </div>
      </header>
      <main className="mx-auto max-w-md space-y-5 px-5 pt-7">
        {loading ? (
          <Skeleton className="h-[500px] rounded-3xl" />
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle>ڕێکخستنی نۆرە</CardTitle>
                <CardDescription>ئەم ڕێکخستنانە تەنها کاریگەرییان لە بەشی بەهارە.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="bahar-recipient">ناوی ئەو کەسەی چاودێری دەکرێت</Label>
                  <Input id="bahar-recipient" value={careRecipient} onChange={(event) => setCareRecipient(event.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bahar-start">بەرواری دەستپێک</Label>
                  <Input id="bahar-start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bahar-duration">ماوەی هەر نۆرە (ڕۆژ)</Label>
                  <Input id="bahar-duration" type="number" min="1" max="365" value={turnDurationDays} onChange={(event) => setTurnDurationDays(event.target.value)} required />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle>ناوەکانی نۆرە</CardTitle>
                <CardDescription>ناو زیاد بکە، بسڕەوە یان ڕیزبەندییان بگۆڕە.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {memberOrder.map((member, index) => (
                  <div key={`${member}-${index}`} className="flex items-center gap-2">
                    <Input value={member} aria-label={`ناوی ئەندامی ${index + 1}`} onChange={(event) => setMemberOrder((members) => members.map((name, i) => i === index ? event.target.value : name))} />
                    <Button type="button" variant="outline" size="icon" aria-label="بەرەو سەرەوە" disabled={index === 0} onClick={() => moveMember(index, -1)}><ChevronUp size={18} /></Button>
                    <Button type="button" variant="outline" size="icon" aria-label="بەرەو خوارەوە" disabled={index === memberOrder.length - 1} onClick={() => moveMember(index, 1)}><ChevronDown size={18} /></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="سڕینەوە" disabled={memberOrder.length <= 1} onClick={() => setMemberOrder((members) => members.filter((_, i) => i !== index))}><Trash2 size={18} className="text-destructive" /></Button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input value={newMember} onChange={(event) => setNewMember(event.target.value)} placeholder="ناوی ئەندامی نوێ" onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addMember(); } }} />
                  <Button type="button" variant="outline" onClick={addMember} aria-label="زیادکردنی ئەندام"><Plus size={18} /> زیادکردن</Button>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-destructive/20">
              <CardContent className="space-y-3 p-5">
                <Label htmlFor="bahar-password">پاسوۆردی تایبەتی بەڕێوەبەری بەهار بۆ پاشەکەوتکردن</Label>
                <Input id="bahar-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full" disabled={saving || memberOrder.some((member) => !member.trim())}>
                  <Save size={17} /> {saving ? "پاشەکەوت دەکرێت..." : "پاشەکەوتکردن"}
                </Button>
              </CardContent>
            </Card>
          </form>
        )}
      </main>
    </div>
  );
}