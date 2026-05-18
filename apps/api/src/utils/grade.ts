export function calcGrade(percentage: number): string {
  if (percentage >= 90) return "Отлично";
  if (percentage >= 75) return "Хорошо";
  if (percentage >= 50) return "Удовлетворительно";
  return "Неудовлетворительно";
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
