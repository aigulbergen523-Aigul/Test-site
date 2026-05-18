import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
        <Link href="/" className="font-semibold text-lg leading-tight">
          Жамбылский политехнический
          <span className="block text-sm text-[var(--muted)] font-normal">высший колледж</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/admin/login" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
            Админ
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
