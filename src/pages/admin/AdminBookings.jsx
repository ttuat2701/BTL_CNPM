import { useCallback, useEffect, useMemo, useState } from 'react';
import BookingDetail from '../../components/BookingDetail';
import Modal from '../../components/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateBlocks';
import {
  IconAlert,
  IconClipboard,
  IconEye,
  IconSearch,
  IconX
} from '../../components/Icons';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import {
  BOOKING_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  getStatusTone
} from '../../utils/booking';
import { formatCurrency, formatDate } from '../../utils/format';

const ALL_TAB = 'Tất cả';

export default function AdminBookings() {
  const { notify } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusTab, setStatusTab] = useState(ALL_TAB);
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getBookings();
      setBookings(list);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải danh sách đơn đặt phòng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const result = { [ALL_TAB]: bookings.length };
    BOOKING_STATUSES.forEach((status) => {
      result[status] = bookings.filter((booking) => booking.status === status).length;
    });
    return result;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return [...bookings]
      .filter((booking) => {
        if (statusTab !== ALL_TAB && booking.status !== statusTab) return false;
        if (paymentFilter !== 'all' && booking.paymentStatus !== paymentFilter) return false;
        if (!keyword) return true;
        return [booking.code, booking.guestName, booking.guestPhone, booking.guestEmail, booking.roomName]
          .join(' ')
          .toLowerCase()
          .includes(keyword);
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [bookings, statusTab, paymentFilter, search]);

  const summary = useMemo(() => {
    const valid = bookings.filter((booking) => booking.status !== 'Đã hủy');
    const totalValue = valid.reduce((sum, booking) => sum + (Number(booking.total) || 0), 0);
    const unpaid = valid.filter((booking) => booking.paymentStatus === 'Chưa thanh toán').length;
    return { totalValue, unpaid, valid: valid.length };
  }, [bookings]);

  const applyUpdate = async (booking, patch, successMessage) => {
    setBusyId(booking.id);
    try {
      const updated = await api.updateBooking(booking.id, { ...patch, updatedAt: new Date().toISOString() });
      setBookings((current) => current.map((item) => (Number(item.id) === Number(updated.id) ? updated : item)));
      if (detailBooking && Number(detailBooking.id) === Number(updated.id)) setDetailBooking(updated);
      notify(successMessage, 'success');
      return true;
    } catch (updateError) {
      notify(updateError.message || 'Không thể cập nhật đơn đặt phòng.', 'error');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = (booking, nextStatus) => {
    if (nextStatus === booking.status) return;
    if (nextStatus === 'Đã hủy') {
      setCancelReason('');
      setCancelTarget({ booking, nextStatus });
      return;
    }
    applyUpdate(booking, { status: nextStatus }, `Đã cập nhật đơn ${booking.code} sang trạng thái “${nextStatus}”.`);
  };

  const handlePaymentChange = (booking, nextPaymentStatus) => {
    if (nextPaymentStatus === booking.paymentStatus) return;
    applyUpdate(booking, { paymentStatus: nextPaymentStatus }, `Đã cập nhật thanh toán đơn ${booking.code}: ${nextPaymentStatus}.`);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    const { booking } = cancelTarget;
    setActionBusy(true);
    const patch = { status: 'Đã hủy' };
    if (cancelReason.trim()) {
      patch.note = booking.note ? `${booking.note} | Hủy bởi lễ tân: ${cancelReason.trim()}` : `Hủy bởi lễ tân: ${cancelReason.trim()}`;
    }
    const ok = await applyUpdate(booking, patch, `Đã hủy đơn ${booking.code}. Phòng được mở lại cho khách khác.`);
    setActionBusy(false);
    if (ok) {
      setCancelTarget(null);
      setCancelReason('');
    }
  };

  if (loading) return <LoadingState label="Đang tải danh sách đơn đặt phòng..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="admin-bookings">
      <div className="admin-page-head">
        <div>
          <h2>Quản lý đơn đặt phòng</h2>
          <p>Xác nhận, cập nhật tiến trình lưu trú và trạng thái thanh toán của từng đơn. Thay đổi được lưu trực tiếp vào db.json.</p>
        </div>
      </div>

      <div className="mini-stat-grid">
        <div className="mini-stat">
          <span>Tổng đơn (chưa hủy)</span>
          <strong>{summary.valid}</strong>
        </div>
        <div className="mini-stat">
          <span>Giá trị đơn chưa hủy</span>
          <strong>{formatCurrency(summary.totalValue)}</strong>
        </div>
        <div className="mini-stat">
          <span>Đơn chờ xác nhận</span>
          <strong>{counts['Chờ xác nhận'] || 0}</strong>
        </div>
        <div className="mini-stat">
          <span>Đơn chưa thanh toán</span>
          <strong>{summary.unpaid}</strong>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar admin-toolbar--stack">
          <div className="status-tabs status-tabs--scroll">
            {[ALL_TAB, ...BOOKING_STATUSES].map((status) => (
              <button
                key={status}
                type="button"
                className={statusTab === status ? 'is-active' : ''}
                onClick={() => setStatusTab(status)}
              >
                {status} <span>{counts[status] || 0}</span>
              </button>
            ))}
          </div>
          <div className="admin-toolbar__filters">
            <div className="input-with-icon admin-toolbar__search">
              <IconSearch size={17} />
              <input
                type="search"
                className="input"
                placeholder="Tìm mã đơn, tên khách, số điện thoại, tên phòng..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search ? (
                <button type="button" className="input-clear" onClick={() => setSearch('')} aria-label="Xóa tìm kiếm">
                  <IconX size={15} />
                </button>
              ) : null}
            </div>
            <select
              className="input admin-select"
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
              aria-label="Lọc theo trạng thái thanh toán"
            >
              <option value="all">Tất cả thanh toán</option>
              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredBookings.length === 0 ? (
          <EmptyState
            icon={<IconClipboard size={30} />}
            title="Không có đơn đặt phòng phù hợp"
            description="Thử chọn trạng thái khác hoặc xóa từ khóa tìm kiếm để xem thêm đơn."
            action={
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  setStatusTab(ALL_TAB);
                  setPaymentFilter('all');
                  setSearch('');
                }}
              >
                Xóa bộ lọc
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table admin-table--bookings">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Phòng và lịch lưu trú</th>
                  <th>Tổng tiền</th>
                  <th>Thanh toán</th>
                  <th>Trạng thái đơn</th>
                  <th className="is-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((booking) => (
                  <tr key={booking.id} className={busyId === booking.id ? 'is-busy' : ''}>
                    <td>
                      <strong className="cell-code">{booking.code}</strong>
                      <span className="cell-sub">{formatDate(booking.createdAt)}</span>
                    </td>
                    <td>
                      <span className="cell-main">{booking.guestName}</span>
                      <span className="cell-sub">{booking.guestPhone}</span>
                      <span className="cell-sub">
                        {PAYMENT_METHODS.find((method) => method.id === booking.paymentMethod)?.label || 'Tại quầy'}
                      </span>
                    </td>
                    <td>
                      <span className="cell-main">{booking.roomName}</span>
                      <span className="cell-sub">
                        {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)} • {booking.nights} đêm
                      </span>
                      <span className="cell-sub">
                        {booking.adults} NL{Number(booking.children) > 0 ? `, ${booking.children} TE` : ''}
                      </span>
                    </td>
                    <td>
                      <strong className="cell-price">{formatCurrency(booking.total)}</strong>
                      {Number(booking.discount) > 0 ? (
                        <span className="cell-sub">Đã giảm {formatCurrency(booking.discount)}</span>
                      ) : null}
                    </td>
                    <td>
                      <select
                        className={`inline-select inline-select--${getStatusTone(booking.paymentStatus)}`}
                        value={booking.paymentStatus}
                        onChange={(event) => handlePaymentChange(booking, event.target.value)}
                        disabled={busyId === booking.id}
                        aria-label={`Trạng thái thanh toán đơn ${booking.code}`}
                      >
                        {PAYMENT_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className={`inline-select inline-select--${getStatusTone(booking.status)}`}
                        value={booking.status}
                        onChange={(event) => handleStatusChange(booking, event.target.value)}
                        disabled={busyId === booking.id}
                        aria-label={`Trạng thái đơn ${booking.code}`}
                      >
                        {BOOKING_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="table-actions table-actions--end">
                        <button
                          type="button"
                          className="btn btn--outline btn--xs"
                          onClick={() => setDetailBooking(booking)}
                        >
                          <IconEye size={15} /> Xem
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredBookings.length > 0 ? (
          <div className="table-foot">
            Hiển thị <strong>{filteredBookings.length}</strong> / {bookings.length} đơn đặt phòng
          </div>
        ) : null}
      </div>

      <Modal
        open={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title={detailBooking ? `Chi tiết đơn ${detailBooking.code}` : 'Chi tiết đơn'}
        size="lg"
        footer={
          <>
            {detailBooking && detailBooking.status === 'Chờ xác nhận' ? (
              <button
                type="button"
                className="btn btn--primary"
                disabled={busyId === detailBooking.id}
                onClick={() => {
                  const target = detailBooking;
                  applyUpdate(target, { status: 'Đã xác nhận' }, `Đã xác nhận đơn ${target.code}.`);
                }}
              >
                Xác nhận đơn
              </button>
            ) : null}
            <button type="button" className="btn btn--outline" onClick={() => setDetailBooking(null)}>
              Đóng
            </button>
          </>
        }
      >
        {detailBooking ? <BookingDetail booking={detailBooking} /> : null}
      </Modal>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!actionBusy) setCancelTarget(null);
        }}
        title="Xác nhận hủy đơn đặt phòng"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setCancelTarget(null)} disabled={actionBusy}>
              Giữ đơn
            </button>
            <button type="button" className="btn btn--danger" onClick={confirmCancel} disabled={actionBusy}>
              {actionBusy ? 'Đang hủy đơn...' : 'Xác nhận hủy'}
            </button>
          </>
        }
      >
        {cancelTarget ? (
          <div className="confirm-body">
            <span className="confirm-icon confirm-icon--danger">
              <IconAlert size={26} />
            </span>
            <p>
              Bạn có chắc muốn hủy đơn <strong>{cancelTarget.booking.code}</strong> của khách{' '}
              <strong>{cancelTarget.booking.guestName}</strong>?
            </p>
            <div className="form-group">
              <label htmlFor="cancel-reason">Lý do hủy (không bắt buộc)</label>
              <textarea
                id="cancel-reason"
                className="input"
                rows="2"
                maxLength={200}
                placeholder="Ví dụ: Khách yêu cầu hủy qua điện thoại..."
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
              />
            </div>
            <p className="confirm-note">
              Sau khi hủy, phòng sẽ được mở lại cho khách khác và đơn không còn được tính vào doanh thu.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
