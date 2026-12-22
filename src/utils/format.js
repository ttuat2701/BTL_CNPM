const currencyFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

export function formatCurrency(value) {
  const amount = Number(value);
  return `${currencyFormatter.format(Number.isFinite(amount) ? Math.round(amount) : 0)} ₫`;
}

export function formatCompactCurrency(value) {
  const amount = Number(value) || 0;
  if (amount >= 1000000000) {
    return `${(amount / 1000000000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tỷ`;
  }
  if (amount >= 1000000) {
    return `${(amount / 1000000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`;
  }
  return currencyFormatter.format(amount);
}

function parseDateOnly(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function formatDate(value) {
  if (!value) return '--';
  const date = parseDateOnly(value) || new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  const day = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return `${day} • ${time}`;
}

export function formatMonthYear(value) {
  if (!value) return '--';
  const date = value instanceof Date ? value : parseDateOnly(value) || new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  return `Tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
}

export function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDays(dateValue, days) {
  const base = parseDateOnly(dateValue) || parseDateOnly(todayISO()) || new Date();
  const date = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  date.setDate(date.getDate() + Number(days || 0));
  return toISODate(date);
}

export function getInitials(name) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'ML';
  return words
    .slice(-2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}
