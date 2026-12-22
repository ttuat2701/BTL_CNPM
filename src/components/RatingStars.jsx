import { IconStar } from './Icons';

export default function RatingStars({ value = 0, size = 16, showValue = false, count = null }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className="rating-stars" aria-label={`${Number(value || 0).toFixed(1)} trên 5 sao`}>
      <span className="rating-stars__icons">
        {[1, 2, 3, 4, 5].map((star) => (
          <IconStar key={star} size={size} className={star <= rounded ? 'star star--filled' : 'star'} />
        ))}
      </span>
      {showValue ? <strong className="rating-stars__value">{Number(value || 0).toFixed(1)}</strong> : null}
      {count !== null ? <span className="rating-stars__count">({count} đánh giá)</span> : null}
    </span>
  );
}
