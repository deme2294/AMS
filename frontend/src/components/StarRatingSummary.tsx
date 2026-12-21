import React from 'react';
import { FaStar, FaStarHalfAlt, FaRegStar } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';

interface StarRatingSummaryProps {
  rating?: number | null;
  totalRatings?: number | null;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Displays a 5-star rating summary with full/half/empty stars and review count,
 * or 5 empty stars with a "Service not reviewed yet" label when unreviewed.
 */
const StarRatingSummary: React.FC<StarRatingSummaryProps> = ({
  rating,
  totalRatings,
  size = 'sm',
  className = '',
}) => {
  const { t } = useTranslation();
  const numericRating = rating != null && !isNaN(Number(rating)) ? Number(rating) : 0;
  const count = totalRatings != null && !isNaN(Number(totalRatings)) ? Number(totalRatings) : 0;
  const hasReviews = numericRating > 0;

  const starSizeClass = size === 'md' ? 'text-sm' : 'text-xs';
  const scoreSizeClass = size === 'md' ? 'text-sm' : 'text-xs';
  const labelSizeClass = size === 'md' ? 'text-xs' : 'text-[11px]';

  const renderFiveStars = (value: number) =>
    Array.from({ length: 5 }, (_, i) => {
      if (value >= i + 0.75) {
        return <FaStar key={i} className={`${starSizeClass} text-amber-400 shrink-0`} />;
      }
      if (value >= i + 0.25) {
        return <FaStarHalfAlt key={i} className={`${starSizeClass} text-amber-400 shrink-0`} />;
      }
      return <FaRegStar key={i} className={`${starSizeClass} text-slate-300 dark:text-slate-600 shrink-0`} />;
    });

  if (!hasReviews) {
    return (
      <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
        <div className="flex items-center gap-0.5" aria-label="0 out of 5 stars">
          {renderFiveStars(0)}
        </div>
        <span className={`${labelSizeClass} text-slate-400 dark:text-slate-500 italic font-medium`}>
          {t('public_homepage.not_reviewed_yet')}
        </span>
      </div>
    );
  }

  const reviewLabel =
    count === 1
      ? t('public_homepage.reviews_count_one', { count })
      : t('public_homepage.reviews_count', { count });

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <div className="flex items-center gap-0.5" aria-label={`${numericRating.toFixed(1)} out of 5 stars`}>
        {renderFiveStars(numericRating)}
      </div>
      <span className={`${scoreSizeClass} font-bold text-amber-600 dark:text-amber-400`}>
        {numericRating.toFixed(1)}
      </span>
      <span className={`${labelSizeClass} text-slate-500 dark:text-slate-400 font-medium`}>
        ({reviewLabel})
      </span>
    </div>
  );
};

export default StarRatingSummary;
