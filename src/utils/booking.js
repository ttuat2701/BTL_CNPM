import { formatCurrency, todayISO } from './format';

export const ROOM_TYPES = ['Standard', 'Deluxe', 'Suite', 'Family', 'VIP'];

export const BOOKING_STATUSES = ['Chờ xác nhận', 'Đã xác nhận', 'Đã nhận phòng', 'Đã trả phòng', 'Đã hủy'];

export const PAYMENT_STATUSES = ['Chưa thanh toán', 'Đã thanh toán'];

export const REVENUE_STATUSES = ['Đã xác nhận', 'Đã nhận phòng', 'Đã trả phòng'];

export const TAX_RATE = 0.13;

export const ALL_AMENITIES = [
  'Wifi',
  'Điều hòa',
  'TV thông minh',
  'Két an toàn',
  'Minibar',
  'Bàn làm việc',
  'Dịch vụ phòng 24/7',
  'Máy pha cà phê',
  'Bồn tắm',
  'Ban công',
  'View biển',
  'View thành phố',
  'View vườn',
  'Bếp nhỏ',
  'Phòng khách riêng',
  'Hồ bơi riêng',
  'Lounge VIP',
  'Đưa đón sân bay'
];

export const FILTER_AMENITIES = [
  'Wifi',
  'Bồn tắm',
  'Ban công',
  'View biển',
  'View thành phố',
  'Bếp nhỏ',
  'Phòng khách riêng',
  'Hồ bơi riêng',
  'Lounge VIP',
  'Đưa đón sân bay'
];

export const PAYMENT_METHODS = [
  {
    id: 'counter',
    label: 'Thanh toán tại quầy',
    description: 'Thanh toán bằng tiền mặt hoặc thẻ khi làm thủ tục nhận phòng.'
  },
  {
    id: 'bank',
    label: 'Chuyển khoản ngân hàng',
    description: 'Chuyển khoản trước khi nhận phòng theo thông tin tài khoản được cung cấp.'
  }
];

export const BANK_INFO = {
  bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)',
  branch: 'Chi nhánh Nha Trang',
  accountNumber: '1028 888 686 868',
  accountName: 'CONG TY TNHH MOC LAN GRAND'
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toUtcTime(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const time = Date.UTC(year, month - 1, day);
  const check = new Date(time);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return time;
}

export function diffNights(checkIn, checkOut) {
  const start = toUtcTime(checkIn);
  const end = toUtcTime(checkOut);
  if (start === null || end === null) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
}

export function validateStayDates(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 'Vui lòng chọn ngày nhận phòng và ngày trả phòng.';
  const start = toUtcTime(checkIn);
  const end = toUtcTime(checkOut);
  if (start === null || end === null) return 'Ngày lưu trú không hợp lệ.';
  if (checkIn < todayISO()) return 'Ngày nhận phòng không được ở quá khứ.';
  if (end <= start) return 'Ngày trả phòng phải sau ngày nhận phòng.';
  return '';
}

export function datesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

export function isBookingBlocking(booking) {
  return Boolean(booking) && booking.status !== 'Đã hủy';
}

export function findConflictingBooking(roomId, checkIn, checkOut, bookings = []) {
  if (!checkIn || !checkOut || checkOut <= checkIn) return null;
  return (
    bookings.find(
      (booking) =>
        Number(booking.roomId) === Number(roomId) &&
        isBookingBlocking(booking) &&
        datesOverlap(checkIn, checkOut, booking.checkIn, booking.checkOut)
    ) || null
  );
}

export function validateGuestCapacity(room, adults, children) {
  if (!room) return 'Không tìm thấy thông tin phòng.';
  const adultCount = Number(adults) || 0;
  const childCount = Number(children) || 0;
  if (adultCount < 1) return 'Cần ít nhất 1 người lớn cho mỗi phòng.';
  if (adultCount > room.maxAdults) {
    return `Phòng ${room.name} chỉ phù hợp tối đa ${room.maxAdults} người lớn.`;
  }
  if (childCount > room.maxChildren) {
    return `Phòng ${room.name} chỉ phù hợp tối đa ${room.maxChildren} trẻ em.`;
  }
  if (adultCount + childCount > room.maxGuests) {
    return `Phòng ${room.name} chỉ phù hợp tối đa ${room.maxGuests} khách.`;
  }
  return '';
}

export function calculateVoucherDiscount(voucher, subtotal) {
  if (!voucher) return 0;
  const base = Number(subtotal) || 0;
  if (base <= 0 || base < (Number(voucher.minOrder) || 0)) return 0;
  if (voucher.type === 'percent') {
    const raw = Math.round((base * (Number(voucher.value) || 0)) / 100);
    const max = Number(voucher.maxDiscount) || 0;
    return max > 0 ? Math.min(raw, max) : raw;
  }
  return Math.min(Number(voucher.value) || 0, base);
}

export function validateVoucher(voucher, subtotal, today = todayISO()) {
  if (!voucher) {
    return { valid: false, discount: 0, message: 'Mã giảm giá không tồn tại. Vui lòng kiểm tra lại.' };
  }
  if (!voucher.active) {
    return { valid: false, discount: 0, message: 'Mã giảm giá này đang tạm dừng áp dụng.' };
  }
  if (voucher.expiryDate && voucher.expiryDate < today) {
    return { valid: false, discount: 0, message: 'Mã giảm giá đã hết hạn sử dụng.' };
  }
  if (voucher.quantity !== undefined && Number(voucher.used || 0) >= Number(voucher.quantity)) {
    return { valid: false, discount: 0, message: 'Mã giảm giá đã hết lượt sử dụng.' };
  }
  if ((Number(subtotal) || 0) < (Number(voucher.minOrder) || 0)) {
    return {
      valid: false,
      discount: 0,
      message: `Đơn tối thiểu ${formatCurrency(voucher.minOrder)} để áp dụng mã ${voucher.code}.`
    };
  }
  const discount = calculateVoucherDiscount(voucher, subtotal);
  if (discount <= 0) {
    return { valid: false, discount: 0, message: 'Mã giảm giá không áp dụng được cho đơn này.' };
  }
  return {
    valid: true,
    discount,
    message: `Đã áp dụng mã ${voucher.code}, tiết kiệm ${formatCurrency(discount)}.`
  };
}

export function calculatePricing(room, nights, voucher) {
  const roomPrice = Number(room?.price) || 0;
  const nightCount = Math.max(0, Number(nights) || 0);
  const subtotal = roomPrice * nightCount;
  const discount = voucher ? calculateVoucherDiscount(voucher, subtotal) : 0;
  const taxable = Math.max(0, subtotal - discount);
  const taxFee = Math.round(taxable * TAX_RATE);
  return {
    roomPrice,
    nights: nightCount,
    subtotal,
    discount,
    taxFee,
    total: taxable + taxFee
  };
}

export function describeVoucher(voucher) {
  if (!voucher) return '';
  if (voucher.type === 'percent') {
    const max = Number(voucher.maxDiscount) > 0 ? `, tối đa ${formatCurrency(voucher.maxDiscount)}` : '';
    return `Giảm ${voucher.value}%${max}`;
  }
  return `Giảm ${formatCurrency(voucher.value)}`;
}

export function getRoomRating(roomId, reviews = []) {
  const list = reviews.filter((review) => Number(review.roomId) === Number(roomId));
  if (list.length === 0) return { average: 0, count: 0 };
  const total = list.reduce((sum, review) => sum + (Number(review.rating) || 0), 0);
  return { average: Math.round((total / list.length) * 10) / 10, count: list.length };
}

export function getStatusTone(value) {
  const tones = {
    'Chờ xác nhận': 'pending',
    'Đã xác nhận': 'confirmed',
    'Đã nhận phòng': 'checkedin',
    'Đã trả phòng': 'completed',
    'Đã hủy': 'cancelled',
    'Chưa thanh toán': 'unpaid',
    'Đã thanh toán': 'paid',
    'Hoạt động': 'active',
    'Bảo trì': 'maintenance',
    active: 'active',
    locked: 'locked'
  };
  return tones[value] || 'neutral';
}

export function generateBookingCode(bookings = []) {
  const year = new Date().getFullYear();
  const existing = new Set(bookings.map((booking) => booking.code));
  let code = '';
  do {
    const digits = Math.floor(1000 + Math.random() * 9000);
    code = `BK-${year}${digits}`;
  } while (existing.has(code));
  return code;
}

export function generateTransferCode(bookingCode) {
  return `MLG${String(bookingCode || '').replace('BK-', '')}`;
}

export function countGuests(adults, children) {
  return (Number(adults) || 0) + (Number(children) || 0);
}

export function roomPassesGuestFilter(room, adults, children) {
  const adultCount = Number(adults) || 0;
  const childCount = Number(children) || 0;
  if (adultCount > 0 && (Number(room.maxAdults) || 0) < adultCount) return false;
  if (childCount > 0 && (Number(room.maxChildren) || 0) < childCount) return false;
  return (Number(room.maxGuests) || 0) >= adultCount + childCount;
}

export function formatGuests(adults, children) {
  const parts = [`${Number(adults) || 0} người lớn`];
  if (Number(children) > 0) parts.push(`${Number(children)} trẻ em`);
  return parts.join(', ');
}

export function isRevenueBooking(booking) {
  return REVENUE_STATUSES.includes(booking?.status);
}
