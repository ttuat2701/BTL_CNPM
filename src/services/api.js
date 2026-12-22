export const API_URL = 'http://localhost:3000';

function buildUrl(path) {
  return `${API_URL}${path}`;
}

async function request(path, options = {}) {
  const { body, headers, ...rest } = options;
  const config = {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(headers || {})
    }
  };
  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path), config);
  } catch (error) {
    const networkError = new Error(
      'Không thể kết nối đến máy chủ dữ liệu. Vui lòng kiểm tra json-server đang chạy tại cổng 3000.'
    );
    networkError.cause = error;
    throw networkError;
  }

  if (!response.ok) {
    let detail = '';
    try {
      const payload = await response.json();
      detail = payload?.message || payload?.error || '';
    } catch (error) {
      detail = '';
    }
    const requestError = new Error(detail || `Yêu cầu dữ liệu thất bại (mã lỗi ${response.status}).`);
    requestError.status = response.status;
    throw requestError;
  }

  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  getRooms: () => request('/rooms'),
  getRoom: (id) => request(`/rooms/${encodeURIComponent(id)}`),
  createRoom: (payload) => request('/rooms', { method: 'POST', body: payload }),
  updateRoom: (id, payload) => request(`/rooms/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteRoom: (id) => request(`/rooms/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getBookings: () => request('/bookings'),
  getBooking: (id) => request(`/bookings/${encodeURIComponent(id)}`),
  createBooking: (payload) => request('/bookings', { method: 'POST', body: payload }),
  updateBooking: (id, payload) => request(`/bookings/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteBooking: (id) => request(`/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getUsers: () => request('/users'),
  getUser: (id) => request(`/users/${encodeURIComponent(id)}`),
  createUser: (payload) => request('/users', { method: 'POST', body: payload }),
  updateUser: (id, payload) => request(`/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteUser: (id) => request(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getVouchers: () => request('/vouchers'),
  createVoucher: (payload) => request('/vouchers', { method: 'POST', body: payload }),
  updateVoucher: (id, payload) => request(`/vouchers/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteVoucher: (id) => request(`/vouchers/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getReviews: () => request('/reviews'),
  createReview: (payload) => request('/reviews', { method: 'POST', body: payload }),
  updateReview: (id, payload) => request(`/reviews/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteReview: (id) => request(`/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' })
};
