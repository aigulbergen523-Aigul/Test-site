import Link from "next/link";

export default function BlockedPage() {
  return (
    <article className="max-w-md mx-auto px-4 py-16 text-center">
      <p className="text-5xl mb-4">⚠️</p>
      <h1 className="text-xl font-bold mb-2">Вы уже проходили этот тест</h1>
      <p className="text-[var(--muted)] mb-8">
        Повторное прохождение для вашей группы и предмета недоступно.
      </p>
      <Link
        href="/"
        className="inline-block px-6 py-3 rounded-xl bg-[var(--accent)] text-white font-semibold"
      >
        На главную
      </Link>
    </article>
  );
}
