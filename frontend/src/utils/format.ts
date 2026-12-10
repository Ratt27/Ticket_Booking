export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatEventDate(isoString: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoString));
}

export function isEventPast(isoString: string): boolean {
  return new Date(isoString).getTime() <= Date.now();
}

export const CATEGORY_OPTIONS = ['concert', 'conference', 'sports', 'theatre'] as const;

export function getCategoryStyles(category: string): {
  badge: string;
  accent: string;
} {
  switch (category.toLowerCase()) {
    case 'concert':
      return {
        badge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
        accent: 'from-fuchsia-500 via-purple-500 to-indigo-500',
      };
    case 'conference':
      return {
        badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        accent: 'from-sky-500 via-cyan-500 to-blue-600',
      };
    case 'sports':
      return {
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        accent: 'from-emerald-500 via-teal-500 to-cyan-600',
      };
    case 'theatre':
      return {
        badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        accent: 'from-amber-500 via-orange-500 to-rose-500',
      };
    default:
      return {
        badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
        accent: 'from-indigo-500 via-violet-500 to-purple-500',
      };
  }
}

export function toDatetimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}
