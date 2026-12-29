import { Link } from "@tanstack/react-router";

/** Branded, indeterminate startup state, not a fake progress percentage. */
export function LoadingScreen({ message, emergency = false }: { message: string; emergency?: boolean }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-8 text-center">
      <div role="status" className="grid w-full max-w-[240px] justify-items-center gap-4" aria-live="polite">
        <img src="/old-touch-mark.svg" alt="" width={88} height={88} className="rounded-3xl shadow-lg" />
        <h1 className="text-2xl font-black leading-tight">Old Touch</h1>
        <div className="h-2 w-40 overflow-hidden rounded-full bg-primary/15" aria-hidden="true"><div className="old-touch-loading-bar" /></div>
        <p className="text-base text-muted-foreground">{message}</p>
      </div>
      {emergency && <Link to="/emergency" className="min-h-12 rounded-xl border-2 border-emergency md:hidden px-4 py-3 text-base font-bold">Emergency help</Link>}
    </main>
  );
}
