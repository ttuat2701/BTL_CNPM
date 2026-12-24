import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/StateBlocks';
import {
  IconArrowRight,
  IconClipboard,
  IconDoor,
  IconTrendingUp,
  IconUsers
} from '../../components/Icons';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  BOOKING_STATUSES,
  ROOM_TYPES,
  getStatusTone,
  isRevenueBooking
} from '../../utils/booking';
import { formatCompactCurrency, formatCurrency, formatDate } from '../../utils/format';

const TYPE_COLORS = {
  Standard: '#5f8070',
  Deluxe: '#2f5d7c',
  Suite: '#b08a4f',
  Family: '#9a6b52',
  VIP: '#142a3a'
};

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function buildMonthlyRevenue(bookings) {
  const timestamps = bookings
    .map((booking) => new Date(booking.createdAt).getTime())
    .filter((value) => Number.isFinite(value));
  const anchorTime = Math.max(Date.now(), ...timestamps);
  const anchor = new Date(anchorTime);
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(anchor.getFullYear(), anchor.getMonth() - offset, 1);
    months.push({
      key: monthKey(date),
      label: `T${date.getMonth() + 1}`,
      fullLabel: `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`,
      year: String(date.getFullYear()),
      value: 0
    });
  }
  bookings.filter(isRevenueBooking).forEach((booking) => {
    const date = new Date(booking.createdAt);
    if (Number.isNaN(date.getTime())) return;
    const target = months.find((month) => month.key === monthKey(date));
    if (target) target.value += Number(booking.total) || 0;
  });
  return months;
}

function RevenueBarChart({ data }) {
  const maxValue = Math.max(...data.map((item) => item.value), 0);
  const step = maxValue > 50000000 ? 20000000 : maxValue > 10000000 ? 5000000 : maxValue > 2000000 ? 1000000 : 500000;
  const niceMax = Math.max(step, Math.ceil(maxValue / step) * step);
  const width = 620;
  const height = 290;
  const padding = { left: 62, right: 18, top: 28, bottom: 48 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const slotWidth = plotWidth / data.length;
  const barWidth = Math.min(48, slotWidth * 0.46);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: niceMax * ratio,
    y: padding.top + plotHeight - plotHeight * ratio
  }));

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="revenue-chart" role="img" aria-label="Biểu đồ doanh thu theo tháng">
        {ticks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={tick.y}
              y2={tick.y}
              className="revenue-chart__grid"
            />
            <text x={padding.left - 10} y={tick.y + 4} textAnchor="end" className="revenue-chart__axis-label">
              {formatCompactCurrency(tick.value)}
            </text>
          </g>
        ))}

        {data.map((item, index) => {
          const rawHeight = (item.value / niceMax) * plotHeight;
          const barHeight = item.value > 0 ? Math.max(rawHeight, 4) : 0;
          const x = padding.left + slotWidth * index + (slotWidth - barWidth) / 2;
          const y = padding.top + plotHeight - barHeight;
          const isHighlight = item.value === maxValue && maxValue > 0;
          return (
            <g key={item.key}>
              <title>{`${item.fullLabel}: ${formatCurrency(item.value)}`}</title>
              {item.value > 0 ? (
                <text x={x + barWidth / 2} y={Math.max(padding.top + 11, y - 8)} textAnchor="middle" className="revenue-chart__value">
                  {formatCompactCurrency(item.value)}
                </text>
              ) : null}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx="7"
                className={`revenue-chart__bar${isHighlight ? ' is-highlight' : ''}`}
              />
              <text x={x + barWidth / 2} y={height - 25} textAnchor="middle" className="revenue-chart__month">
                {item.label}
              </text>
              <text x={x + barWidth / 2} y={height - 8} textAnchor="middle" className="revenue-chart__year">
                {item.year}
              </text>
            </g>
          );
        })}

        <line
          x1={padding.left}
          x2={width - padding.right}
          y1={padding.top + plotHeight}
          y2={padding.top + plotHeight}
          className="revenue-chart__axis"
        />
      </svg>
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [roomList, bookingList, userList] = await Promise.all([api.getRooms(), api.getBookings(), api.getUsers()]);
      setRooms(roomList);
      setBookings(bookingList);
      setUsers(userList);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải dữ liệu tổng quan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const activeRooms = rooms.filter((room) => room.status === 'Hoạt động');
    const maintenanceRooms = rooms.filter((room) => room.status !== 'Hoạt động');
    const customers = users.filter((item) => item.role === 'customer');
    const lockedCustomers = customers.filter((item) => item.status === 'locked');
    const revenueBookings = bookings.filter(isRevenueBooking);
    const totalRevenue = revenueBookings.reduce((sum, booking) => sum + (Number(booking.total) || 0), 0);
    const pendingBookings = bookings.filter((booking) => booking.status === 'Chờ xác nhận');
    return {
      activeRooms,
      maintenanceRooms,
      customers,
      lockedCustomers,
      revenueBookings,
      totalRevenue,
      pendingBookings
    };
  }, [rooms, bookings, users]);

  const monthlyRevenue = useMemo(() => buildMonthlyRevenue(bookings), [bookings]);

  const revenueByType = useMemo(() => {
    const total = stats.totalRevenue || 1;
    return ROOM_TYPES.map((type) => {
      const list = stats.revenueBookings.filter((booking) => booking.roomType === type);
      const value = list.reduce((sum, booking) => sum + (Number(booking.total) || 0), 0);
      return {
        type,
        value,
        orders: list.length,
        percent: stats.totalRevenue > 0 ? Math.round((value / total) * 1000) / 10 : 0
      };
    });
  }, [stats.revenueBookings, stats.totalRevenue]);

  const recentBookings = useMemo(
    () => [...bookings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
    [bookings]
  );

  const statusCounts = useMemo(
    () =>
      BOOKING_STATUSES.map((status) => ({
        status,
        count: bookings.filter((booking) => booking.status === status).length
      })),
    [bookings]
  );

  if (loading) return <LoadingState label="Đang tải dữ liệu tổng quan..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="admin-dashboard">
      <div className="admin-greeting">
        <div>
          <h2>Xin chào, {user?.name}!</h2>
          <p>Đây là bức tranh tổng thể về hoạt động kinh doanh của Mộc Lan Grand.</p>
        </div>
        <Link to="/admin/bookings" className="btn btn--primary">
          Quản lý đơn đặt phòng <IconArrowRight size={17} />
        </Link>
      </div>

      <div className="stat-grid">
        <article className="stat-card stat-card--gold">
          <span className="stat-card__icon">
            <IconTrendingUp size={23} />
          </span>
          <div>
            <span className="stat-card__label">Tổng doanh thu</span>
            <strong className="stat-card__value">{formatCurrency(stats.totalRevenue)}</strong>
            <small>Đơn Đã xác nhận, Đã nhận phòng, Đã trả phòng</small>
          </div>
        </article>

        <article className="stat-card stat-card--navy">
          <span className="stat-card__icon">
            <IconClipboard size={23} />
          </span>
          <div>
            <span className="stat-card__label">Tổng số đơn đặt</span>
            <strong className="stat-card__value">{bookings.length}</strong>
            <small>{stats.pendingBookings.length} đơn đang chờ xác nhận</small>
          </div>
        </article>

        <article className="stat-card stat-card--green">
          <span className="stat-card__icon">
            <IconDoor size={23} />
          </span>
          <div>
            <span className="stat-card__label">Phòng đang hoạt động</span>
            <strong className="stat-card__value">
              {stats.activeRooms.length}
              <em>/ {rooms.length}</em>
            </strong>
            <small>{stats.maintenanceRooms.length} phòng đang bảo trì</small>
          </div>
        </article>

        <article className="stat-card stat-card--bronze">
          <span className="stat-card__icon">
            <IconUsers size={23} />
          </span>
          <div>
            <span className="stat-card__label">Tổng khách hàng</span>
            <strong className="stat-card__value">{stats.customers.length}</strong>
            <small>{stats.lockedCustomers.length} tài khoản đang bị khóa</small>
          </div>
        </article>
      </div>

      <div className="dashboard-charts">
        <section className="admin-card chart-card">
          <div className="admin-card__head">
            <div>
              <h2>Doanh thu theo tháng</h2>
              <p>6 tháng gần nhất, tính theo ngày tạo đơn hợp lệ</p>
            </div>
            <span className="pill pill--soft">Đơn vị: VND</span>
          </div>
          <RevenueBarChart data={monthlyRevenue} />
        </section>

        <section className="admin-card type-revenue-card">
          <div className="admin-card__head">
            <div>
              <h2>Doanh thu theo loại phòng</h2>
              <p>Cơ cấu doanh thu toàn thời gian</p>
            </div>
          </div>
          <div className="type-revenue-list">
            {revenueByType.map((item) => (
              <div className="type-revenue" key={item.type}>
                <div className="type-revenue__top">
                  <div>
                    <strong>{item.type}</strong>
                    <span>{item.orders} đơn</span>
                  </div>
                  <div>
                    <strong>{formatCurrency(item.value)}</strong>
                    <span>{item.percent}%</span>
                  </div>
                </div>
                <div className="type-revenue__track">
                  <div
                    className="type-revenue__fill"
                    style={{ width: `${item.percent}%`, backgroundColor: TYPE_COLORS[item.type] }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="type-revenue__total">
            <span>Tổng doanh thu ghi nhận</span>
            <strong>{formatCurrency(stats.totalRevenue)}</strong>
          </div>
        </section>
      </div>

      <div className="dashboard-bottom">
        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Đơn đặt phòng mới nhất</h2>
              <p>5 đơn được tạo gần đây nhất trên hệ thống</p>
            </div>
            <Link to="/admin/bookings" className="text-link">
              Xem tất cả <IconArrowRight size={15} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách hàng</th>
                  <th>Phòng</th>
                  <th>Lịch lưu trú</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <strong className="cell-code">{booking.code}</strong>
                    </td>
                    <td>
                      <span className="cell-main">{booking.guestName}</span>
                      <span className="cell-sub">{booking.guestPhone}</span>
                    </td>
                    <td>
                      <span className="cell-main">{booking.roomName}</span>
                      <span className="cell-sub">{booking.roomType}</span>
                    </td>
                    <td>
                      <span className="cell-main">
                        {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}
                      </span>
                      <span className="cell-sub">{booking.nights} đêm</span>
                    </td>
                    <td>
                      <strong className="cell-price">{formatCurrency(booking.total)}</strong>
                    </td>
                    <td>
                      <span className={`badge badge--${getStatusTone(booking.status)}`}>{booking.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-card status-overview-card">
          <div className="admin-card__head">
            <div>
              <h2>Trạng thái đơn đặt</h2>
              <p>Phân bổ theo tiến trình xử lý</p>
            </div>
          </div>
          <div className="status-overview">
            {statusCounts.map((item) => {
              const percent = bookings.length > 0 ? Math.round((item.count / bookings.length) * 100) : 0;
              return (
                <div className="status-overview__row" key={item.status}>
                  <div>
                    <span className={`badge badge--${getStatusTone(item.status)}`}>{item.status}</span>
                    <strong>{item.count} đơn</strong>
                  </div>
                  <div className="status-overview__track">
                    <div className={`status-overview__fill status-overview__fill--${getStatusTone(item.status)}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
