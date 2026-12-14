import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] bg-background text-foreground text-center px-4">
      <h1 className="text-6xl font-bold text-primary mb-4">٤٠٤</h1>
      <p className="text-xl mb-8">ئەم پەڕەیە نەدۆزرایەوە.</p>
      <Link href="/" className="inline-flex items-center justify-center h-11 px-8 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">
        گەڕانەوە بۆ سەرەتا
      </Link>
    </div>
  );
}