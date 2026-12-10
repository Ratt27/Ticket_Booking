import { Mic, Music, Theater, Ticket, Trophy } from 'lucide-react';
import { getCategoryStyles } from '../utils/format';

interface CategoryBadgeProps {
  category: string;
  featured?: boolean;
}

export function CategoryIcon({
  category,
  className = 'h-4 w-4',
}: {
  category: string;
  className?: string;
}) {
  const props = { className, strokeWidth: 1.75 };
  switch (category.toLowerCase()) {
    case 'concert':
      return <Music {...props} />;
    case 'conference':
      return <Mic {...props} />;
    case 'sports':
      return <Trophy {...props} />;
    case 'theatre':
      return <Theater {...props} />;
    default:
      return <Ticket {...props} />;
  }
}

export function CategoryBadge({ category, featured = true }: CategoryBadgeProps) {
  const styles = getCategoryStyles(category);

  return (
    <div className="inline-flex items-center gap-2">
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full border ${
          featured
            ? 'border-[#C85A32]/25 bg-[#FAF8F5] text-[#C85A32]'
            : 'border-[#E2DDD5] bg-[#F2EFE9] text-[#6E685F]'
        }`}
      >
        <CategoryIcon category={category} className="h-3.5 w-3.5" />
      </span>
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles.badge}`}
      >
        {category}
      </span>
    </div>
  );
}
