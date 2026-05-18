"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const links = [
  { href: "/admin", label: "Обзор" },
  { href: "/admin/results", label: "Результаты" },
  { href: "/admin/questions", label: "Вопросы" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === "/admin/login") return;
    if (!localStorage.getItem("adminToken")) router.replace("/admin/login");
  }, [pathname, router]);

  if (pathname === "/admin/login") return <>{children}</>;

  function logout() {
    localStorage.removeItem("adminToken");
    router.push("/admin/login");
  }

  return (
    <div className="min-h-[calc(100vh-73px)] flex flex-col md:flex-row">
      <aside className="md:w-56 border-b md:border-b-0 md:border-r border-[var(--border)] bg-[var(--card)] p-4">
        <p className="font-semibold mb-4 text-sm">Админ-панель</p>
        <nav className="flex md:flex-col gap-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-2 rounded-lg text-sm ${
                pathname === l.href ? "bg-[var(--accent)] text-white" : "hover:bg-[var(--bg)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={logout}
          className="mt-4 text-sm text-[var(--muted)] hover:text-red-600"
        >
          Выйти
        </button>
      </aside>
      <div className="flex-1 p-4 md:p-8">{children}</div>
    </div>
  );
}
