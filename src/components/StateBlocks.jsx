import { IconAlert, IconRotate } from './Icons';

export function LoadingState({ label = 'Đang tải dữ liệu...' }) {
  return (
    <div className="state-block" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function FullPageLoader({ label = 'Đang kiểm tra phiên đăng nhập...' }) {
  return (
    <div className="full-loader" role="status">
      <span className="spinner spinner--light" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ message = 'Đã có lỗi xảy ra.', onRetry }) {
  return (
    <div className="state-block state-block--error" role="alert">
      <span className="state-block__icon">
        <IconAlert size={28} />
      </span>
      <h3>Không thể tải dữ liệu</h3>
      <p>{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn--primary btn--sm" onClick={onRetry}>
          <IconRotate size={16} /> Thử lại
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="state-block state-block--empty">
      {icon ? <span className="state-block__icon">{icon}</span> : null}
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action || null}
    </div>
  );
}

export function RoomCardSkeleton() {
  return (
    <div className="room-card room-card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--image" />
      <div className="room-card__body">
        <div className="skeleton skeleton--line skeleton--w40" />
        <div className="skeleton skeleton--line skeleton--w80" />
        <div className="skeleton skeleton--line skeleton--w60" />
      </div>
    </div>
  );
}
