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
        badge: 'bg-[#C85A32]/12 text-[#8F3718] border-[#C85A32]/30',
        accent: 'from-[#C85A32] via-[#D96D45] to-[#A84724]',
      };
    case 'conference':
      return {
        badge: 'bg-[#465E54]/12 text-[#2E4039] border-[#465E54]/30',
        accent: 'from-[#465E54] via-[#5E7A6E] to-[#3B5148]',
      };
    case 'sports':
      return {
        badge: 'bg-[#2E6648]/12 text-[#1F4A33] border-[#2E6648]/30',
        accent: 'from-[#2E6648] via-[#3F805D] to-[#235239]',
      };
    case 'theatre':
      return {
        badge: 'bg-[#945D14]/12 text-[#6B420A] border-[#945D14]/30',
        accent: 'from-[#A86B19] via-[#C48228] to-[#8C5610]',
      };
    default:
      return {
        badge: 'bg-[#6E685F]/15 text-[#45413B] border-[#6E685F]/30',
        accent: 'from-[#6E685F] via-[#8A8378] to-[#57524A]',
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
