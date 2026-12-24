import { useCallback, useEffect, useMemo, useState } from 'react';
import Modal from '../../components/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateBlocks';
import {
  IconAlert,
  IconCheckCircle,
  IconLock,
  IconSearch,
  IconUnlock,
  IconUsers
} from '../../components/Icons';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { getStatusTone, isRevenueBooking } from '../../utils/booking';
import { formatCurrency, formatDate, getInitials } from '../../utils/format';

const STATUS_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'active', label: 'Đang hoạt động' },
  { id: 'locked', label: 'Đã khóa' }
];

export default function AdminCustomers() {
  const { notify } = useToast();
  const [customers, setCustomers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('all');
  const [sortBy, setSortBy] = useState('bookings');
  const [toggleTarget, setToggleTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [userList, bookingList] = await Promise.all([api.getUsers(), api.getBookings()]);
      setCustomers(userList.filter((item) => item.role === 'customer'));
      setBookings(bookingList);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải danh sách khách hàng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rows = useMemo(() => {
    return customers.map((customer) => {
      const ownBookings = bookings.filter((booking) => Number(booking.userId) === Number(customer.id));
      const activeBookings = ownBookings.filter((booking) => booking.status !== 'Đã hủy');
      const revenueBookings = ownBookings.filter(isRevenueBooking);
      const totalSpent = revenueBookings.reduce((sum, booking) => sum + (Number(booking.total) || 0), 0);
      const pending = ownBookings.filter((booking) => booking.status === 'Chờ xác nhận').length;
      const lastBooking = ownBookings
        .slice()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      return {
        ...customer,
        bookingCount: ownBookings.length,
        activeBookingCount: activeBookings.length,
        pendingCount: pending,
        totalSpent,
        lastBooking
      };
    });
  }, [customers, bookings]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      active: rows.filter((row) => row.status !== 'locked').length,
      locked: rows.filter((row) => row.status === 'locked').length
    }),
    [rows]
  );

  const totalRevenue = useMemo(() => rows.reduce((sum, row) => sum + row.totalSpent, 0), [rows]);

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const list = rows.filter((row) => {
      if (statusTab === 'active' && row.status === 'locked') return false;
      if (statusTab === 'locked' && row.status !== 'locked') return false;
      if (!keyword) return true;
      return [row.name, row.email, row.phone].join(' ').toLowerCase().includes(keyword);
    });
    if (sortBy === 'name') {
      return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi'));
    }
    if (sortBy === 'spent') {
      return list.sort((a, b) => b.totalSpent - a.totalSpent);
    }
    if (sortBy === 'joined') {
      return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return list.sort((a, b) => b.bookingCount - a.bookingCount);
  }, [rows, search, statusTab, sortBy]);

  const confirmToggle = async () => {
    if (!toggleTarget) return;
    const nextStatus = toggleTarget.status === 'locked' ? 'active' : 'locked';
    setActionBusy(true);
    try {
      const updated = await api.updateUser(toggleTarget.id, { status: nextStatus });
      setCustomers((current) => current.map((item) => (Number(item.id) === Number(updated.id) ? updated : item)));
      notify(
        nextStatus === 'locked'
          ? `Đã khóa tài khoản ${toggleTarget.name}. Khách hàng sẽ không thể đăng nhập.`
          : `Đã mở khóa tài khoản ${toggleTarget.name}.`,
        'success'
      );
      setToggleTarget(null);
    } catch (toggleError) {
      notify(toggleError.message || 'Không thể cập nhật trạng thái tài khoản.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) return <LoadingState label="Đang tải danh sách khách hàng..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="admin-customers">
      <div className="admin-page-head">
        <div>
          <h2>Quản lý khách hàng</h2>
          <p>Theo dõi số lượng đơn đặt phòng, tổng chi tiêu và khóa/mở khóa tài khoản khách hàng khi cần thiết.</p>
        </div>
      </div>

      <div className="mini-stat-grid">
        <div className="mini-stat">
          <span>Tổng khách hàng</span>
          <strong>{counts.all}</strong>
        </div>
        <div className="mini-stat">
          <span>Đang hoạt động</span>
          <strong>{counts.active}</strong>
        </div>
        <div className="mini-stat">
          <span>Tài khoản bị khóa</span>
          <strong>{counts.locked}</strong>
        </div>
        <div className="mini-stat">
          <span>Doanh thu từ khách hàng</span>
          <strong>{formatCurrency(totalRevenue)}</strong>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar admin-toolbar--stack">
          <div className="status-tabs">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={statusTab === tab.id ? 'is-active' : ''}
                onClick={() => setStatusTab(tab.id)}
              >
                {tab.label} <span>{counts[tab.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-toolbar__filters">
            <div className="input-with-icon admin-toolbar__search">
              <IconSearch size={17} />
              <input
                type="search"
                className="input"
                placeholder="Tìm theo tên, email hoặc số điện thoại..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select
              className="input admin-select"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sắp xếp khách hàng"
            >
              <option value="bookings">Nhiều đơn nhất</option>
              <option value="spent">Chi tiêu cao nhất</option>
              <option value="joined">Mới tham gia gần đây</option>
              <option value="name">Tên A → Z</option>
            </select>
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={30} />}
            title="Không tìm thấy khách hàng phù hợp"
            description="Thử đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái tài khoản."
            action={
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  setSearch('');
                  setStatusTab('all');
                }}
              >
                Xóa bộ lọc
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table admin-table--customers">
              <thead>
                <tr>
                  <th>Khách hàng</th>
                  <th>Liên hệ</th>
                  <th>Ngày tham gia</th>
                  <th>Đơn đặt phòng</th>
                  <th>Tổng chi tiêu</th>
                  <th>Trạng thái</th>
                  <th className="is-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const locked = row.status === 'locked';
                  return (
                    <tr key={row.id} className={locked ? 'is-locked' : ''}>
                      <td>
                        <div className="customer-cell">
                          <span className={`avatar avatar--sm${locked ? ' avatar--muted' : ''}`}>{getInitials(row.name)}</span>
                          <div>
                            <strong>{row.name}</strong>
                            <span>Mã KH #{String(row.id).padStart(3, '0')}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="cell-main">{row.email}</span>
                        <span className="cell-sub">{row.phone || 'Chưa có số điện thoại'}</span>
                      </td>
                      <td>
                        <span className="cell-main">{formatDate(row.createdAt)}</span>
                        {row.lastBooking ? <span className="cell-sub">Đơn gần nhất: {formatDate(row.lastBooking.createdAt)}</span> : null}
                      </td>
                      <td>
                        <strong className="cell-number">{row.bookingCount}</strong>
                        <span className="cell-sub">
                          {row.pendingCount > 0 ? `${row.pendingCount} chờ xác nhận` : `${row.activeBookingCount} đơn chưa hủy`}
                        </span>
                      </td>
                      <td>
                        <strong className="cell-price">{formatCurrency(row.totalSpent)}</strong>
                        <span className="cell-sub">Tính đơn đã xác nhận trở lên</span>
                      </td>
                      <td>
                        <span className={`badge badge--${getStatusTone(locked ? 'locked' : 'active')}`}>
                          {locked ? 'Đã khóa' : 'Đang hoạt động'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions table-actions--end">
                          <button
                            type="button"
                            className={`btn btn--xs ${locked ? 'btn--primary' : 'btn--danger-outline'}`}
                            onClick={() => setToggleTarget(row)}
                          >
                            {locked ? <IconUnlock size={15} /> : <IconLock size={15} />}
                            {locked ? 'Mở khóa' : 'Khóa'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredRows.length > 0 ? (
          <div className="table-foot">
            Hiển thị <strong>{filteredRows.length}</strong> / {rows.length} khách hàng
          </div>
        ) : null}
      </div>

      <Modal
        open={Boolean(toggleTarget)}
        onClose={() => {
          if (!actionBusy) setToggleTarget(null);
        }}
        title={toggleTarget?.status === 'locked' ? 'Mở khóa tài khoản khách hàng' : 'Khóa tài khoản khách hàng'}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setToggleTarget(null)} disabled={actionBusy}>
              Hủy
            </button>
            <button
              type="button"
              className={`btn ${toggleTarget?.status === 'locked' ? 'btn--primary' : 'btn--danger'}`}
              onClick={confirmToggle}
              disabled={actionBusy}
            >
              {actionBusy ? 'Đang xử lý...' : toggleTarget?.status === 'locked' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
            </button>
          </>
        }
      >
        {toggleTarget ? (
          <div className="confirm-body">
            <span className={`confirm-icon${toggleTarget.status === 'locked' ? ' confirm-icon--success' : ' confirm-icon--danger'}`}>
              {toggleTarget.status === 'locked' ? <IconCheckCircle size={26} /> : <IconAlert size={26} />}
            </span>
            {toggleTarget.status === 'locked' ? (
              <p>
                Bạn có chắc muốn mở khóa tài khoản của <strong>{toggleTarget.name}</strong> ({toggleTarget.email})? Khách hàng sẽ có thể đăng nhập và
                đặt phòng trở lại.
              </p>
            ) : (
              <>
                <p>
                  Bạn có chắc muốn khóa tài khoản của <strong>{toggleTarget.name}</strong> ({toggleTarget.email})?
                </p>
                <p className="confirm-note">
                  Khi bị khóa, khách hàng sẽ không thể đăng nhập vào hệ thống cho đến khi được mở khóa. Lịch sử đơn đặt phòng vẫn được giữ nguyên.
                </p>
              </>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
