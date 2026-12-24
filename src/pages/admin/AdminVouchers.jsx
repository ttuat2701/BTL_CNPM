import { useCallback, useEffect, useMemo, useState } from 'react';
import Modal from '../../components/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateBlocks';
import {
  IconAlert,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconCopy,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTicket,
  IconTrash
} from '../../components/Icons';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { describeVoucher } from '../../utils/booking';
import { formatCurrency, formatDate, todayISO } from '../../utils/format';

const EMPTY_FORM = {
  code: '',
  description: '',
  type: 'percent',
  value: 10,
  minOrder: 1000000,
  maxDiscount: 500000,
  quantity: 50,
  used: 0,
  expiryDate: '',
  active: true
};

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'active', label: 'Đang áp dụng' },
  { id: 'inactive', label: 'Tạm dừng' },
  { id: 'expired', label: 'Hết hạn' }
];

function getVoucherState(voucher, today) {
  if (voucher.expiryDate && voucher.expiryDate < today) return 'expired';
  if (!voucher.active) return 'inactive';
  return 'active';
}

function getStateLabel(state) {
  if (state === 'expired') return 'Hết hạn';
  if (state === 'inactive') return 'Tạm dừng';
  return 'Đang áp dụng';
}

function getStateTone(state) {
  if (state === 'expired') return 'cancelled';
  if (state === 'inactive') return 'maintenance';
  return 'active';
}

export default function AdminVouchers() {
  const { notify } = useToast();
  const today = todayISO();

  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getVouchers();
      setVouchers(list);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải danh sách mã giảm giá.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const result = { all: vouchers.length, active: 0, inactive: 0, expired: 0 };
    vouchers.forEach((voucher) => {
      const state = getVoucherState(voucher, today);
      result[state] += 1;
    });
    return result;
  }, [vouchers, today]);

  const filteredVouchers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return vouchers.filter((voucher) => {
      const state = getVoucherState(voucher, today);
      if (filter !== 'all' && state !== filter) return false;
      if (!keyword) return true;
      return [voucher.code, voucher.description].join(' ').toLowerCase().includes(keyword);
    });
  }, [vouchers, filter, search, today]);

  const openCreateForm = () => {
    setEditingVoucher(null);
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 3);
    setForm({
      ...EMPTY_FORM,
      expiryDate: `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}-${String(nextMonth.getDate()).padStart(2, '0')}`
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditForm = (voucher) => {
    setEditingVoucher(voucher);
    setForm({
      code: voucher.code || '',
      description: voucher.description || '',
      type: voucher.type === 'fixed' ? 'fixed' : 'percent',
      value: Number(voucher.value) || 0,
      minOrder: Number(voucher.minOrder) || 0,
      maxDiscount: Number(voucher.maxDiscount) || 0,
      quantity: Number(voucher.quantity) || 0,
      used: Number(voucher.used) || 0,
      expiryDate: voucher.expiryDate || '',
      active: Boolean(voucher.active)
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingVoucher(null);
  };

  const updateForm = (field, value) => {
    setForm((current) => {
      if (field === 'type' && value === 'fixed') {
        return { ...current, type: value, maxDiscount: 0 };
      }
      return { ...current, [field]: value };
    });
    if (formErrors[field]) setFormErrors((current) => ({ ...current, [field]: '' }));
  };

  const validateForm = () => {
    const errors = {};
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) {
      errors.code = 'Mã cần 3–20 ký tự, chỉ gồm chữ cái không dấu và chữ số.';
    } else {
      const duplicated = vouchers.some(
        (voucher) =>
          String(voucher.code || '').toUpperCase() === code &&
          (!editingVoucher || Number(voucher.id) !== Number(editingVoucher.id))
      );
      if (duplicated) errors.code = 'Mã giảm giá này đã tồn tại. Vui lòng chọn mã khác.';
    }
    if (form.description.trim().length < 10) errors.description = 'Mô tả cần ít nhất 10 ký tự.';
    const value = Number(form.value);
    if (form.type === 'percent') {
      if (!Number.isFinite(value) || value < 1 || value > 100) errors.value = 'Giá trị phần trăm phải từ 1 đến 100.';
    } else if (!Number.isFinite(value) || value < 10000) {
      errors.value = 'Giá trị giảm tối thiểu là 10.000 ₫.';
    }
    const minOrder = Number(form.minOrder);
    if (!Number.isFinite(minOrder) || minOrder < 0) errors.minOrder = 'Giá trị đơn tối thiểu không hợp lệ.';
    if (form.type === 'percent') {
      const maxDiscount = Number(form.maxDiscount);
      if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
        errors.maxDiscount = 'Mức giảm tối đa không hợp lệ (nhập 0 nếu không giới hạn).';
      }
    }
    const quantity = Number(form.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) errors.quantity = 'Số lượng phải là số nguyên ít nhất 1.';
    if (Number(form.used) > quantity) errors.quantity = `Số lượng không được nhỏ hơn số lượt đã dùng (${form.used}).`;
    if (!form.expiryDate) {
      errors.expiryDate = 'Vui lòng chọn ngày hết hạn.';
    } else if (!editingVoucher && form.expiryDate < today) {
      errors.expiryDate = 'Ngày hết hạn của mã mới phải từ hôm nay trở đi.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      notify('Vui lòng kiểm tra lại thông tin mã giảm giá.', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      type: form.type,
      value: Number(form.value),
      minOrder: Number(form.minOrder),
      maxDiscount: form.type === 'percent' ? Number(form.maxDiscount) : 0,
      expiryDate: form.expiryDate,
      quantity: Number(form.quantity),
      used: Number(form.used) || 0,
      active: Boolean(form.active)
    };
    try {
      if (editingVoucher) {
        const updated = await api.updateVoucher(editingVoucher.id, payload);
        setVouchers((current) => current.map((item) => (Number(item.id) === Number(updated.id) ? updated : item)));
        notify(`Đã cập nhật mã giảm giá ${updated.code}.`, 'success');
      } else {
        const created = await api.createVoucher(payload);
        setVouchers((current) => [...current, created]);
        notify(`Đã tạo mã giảm giá ${created.code}.`, 'success');
      }
      setFormOpen(false);
      setEditingVoucher(null);
    } catch (saveError) {
      notify(saveError.message || 'Không thể lưu mã giảm giá.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (voucher) => {
    setTogglingId(voucher.id);
    try {
      const updated = await api.updateVoucher(voucher.id, { active: !voucher.active });
      setVouchers((current) => current.map((item) => (Number(item.id) === Number(updated.id) ? updated : item)));
      notify(
        updated.active ? `Đã bật áp dụng mã ${voucher.code}.` : `Đã tạm dừng áp dụng mã ${voucher.code}.`,
        'success'
      );
    } catch (toggleError) {
      notify(toggleError.message || 'Không thể đổi trạng thái mã giảm giá.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      const freshBookings = await api.getBookings();
      const targetCode = String(deleteTarget.code || '').toUpperCase();
      const usedBookings = freshBookings.filter(
        (booking) =>
          Number(booking.voucherId) === Number(deleteTarget.id) ||
          (targetCode && String(booking.voucherCode || '').toUpperCase() === targetCode)
      );
      if (usedBookings.length > 0) {
        notify(
          `Không thể xóa mã ${deleteTarget.code} vì đã được sử dụng trong ${usedBookings.length} đơn đặt phòng. Hãy tạm dừng mã nếu không muốn áp dụng tiếp.`,
          'error'
        );
        setDeleteTarget(null);
        return;
      }
      await api.deleteVoucher(deleteTarget.id);
      setVouchers((current) => current.filter((item) => Number(item.id) !== Number(deleteTarget.id)));
      notify(`Đã xóa mã giảm giá ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } catch (deleteError) {
      notify(deleteError.message || 'Không thể xóa mã giảm giá.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`Đã sao chép mã ${code}.`, 'success');
    } catch (copyError) {
      notify(`Mã giảm giá: ${code}`, 'info');
    }
  };

  if (loading) return <LoadingState label="Đang tải danh sách mã giảm giá..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="admin-vouchers">
      <div className="admin-page-head">
        <div>
          <h2>Quản lý mã giảm giá</h2>
          <p>Tạo và quản lý các chương trình ưu đãi. Mã đang áp dụng, còn hạn và còn lượt sẽ hiển thị trên trang chủ khách hàng.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={openCreateForm}>
          <IconPlus size={18} /> Thêm mã giảm giá
        </button>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar admin-toolbar--stack">
          <div className="status-tabs">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={filter === item.id ? 'is-active' : ''}
                onClick={() => setFilter(item.id)}
              >
                {item.label} <span>{counts[item.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-toolbar__filters">
            <div className="input-with-icon admin-toolbar__search">
              <IconSearch size={17} />
              <input
                type="search"
                className="input"
                placeholder="Tìm theo mã hoặc mô tả..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
        </div>

        {filteredVouchers.length === 0 ? (
          <EmptyState
            icon={<IconTicket size={30} />}
            title="Không có mã giảm giá phù hợp"
            description="Thử xóa bộ lọc hoặc tạo một chương trình ưu đãi mới cho khách hàng."
            action={
              <button type="button" className="btn btn--primary btn--sm" onClick={openCreateForm}>
                <IconPlus size={16} /> Thêm mã giảm giá
              </button>
            }
          />
        ) : (
          <div className="voucher-admin-grid">
            {filteredVouchers.map((voucher) => {
              const state = getVoucherState(voucher, today);
              const isPercent = voucher.type === 'percent';
              const usage = Number(voucher.quantity) > 0 ? Math.min(100, Math.round((Number(voucher.used || 0) / Number(voucher.quantity)) * 100)) : 0;
              const exhausted = Number(voucher.used || 0) >= Number(voucher.quantity);
              return (
                <article className={`voucher-admin-card voucher-admin-card--${state}`} key={voucher.id}>
                  <div className="voucher-admin-card__top">
                    <div className="voucher-admin-card__code">
                      <span className="voucher-admin-card__value">{isPercent ? `${voucher.value}%` : formatCurrency(voucher.value)}</span>
                      <div>
                        <strong>{voucher.code}</strong>
                        <button type="button" onClick={() => copyCode(voucher.code)} aria-label={`Sao chép mã ${voucher.code}`} title="Sao chép mã">
                          <IconCopy size={14} />
                        </button>
                      </div>
                    </div>
                    <span className={`badge badge--${getStateTone(state)}`}>{getStateLabel(state)}</span>
                  </div>

                  <p className="voucher-admin-card__desc">{voucher.description}</p>

                  <dl className="voucher-admin-card__meta">
                    <div>
                      <dt>Ưu đãi</dt>
                      <dd>{describeVoucher(voucher)}</dd>
                    </div>
                    <div>
                      <dt>Đơn tối thiểu</dt>
                      <dd>{Number(voucher.minOrder) > 0 ? formatCurrency(voucher.minOrder) : 'Không yêu cầu'}</dd>
                    </div>
                    <div>
                      <dt>Hết hạn</dt>
                      <dd className={voucher.expiryDate && voucher.expiryDate < today ? 'is-danger' : ''}>
                        <IconCalendar size={14} /> {formatDate(voucher.expiryDate)}
                      </dd>
                    </div>
                  </dl>

                  <div className="voucher-admin-card__usage">
                    <div>
                      <span>Đã sử dụng</span>
                      <strong>
                        {Number(voucher.used || 0)} / {Number(voucher.quantity || 0)} lượt
                      </strong>
                    </div>
                    <div className="usage-track">
                      <div className={`usage-track__fill${exhausted ? ' is-full' : ''}`} style={{ width: `${usage}%` }} />
                    </div>
                    {exhausted ? <small className="is-danger">Mã đã hết lượt sử dụng</small> : <small>Còn {Math.max(0, Number(voucher.quantity || 0) - Number(voucher.used || 0))} lượt</small>}
                  </div>

                  <div className="voucher-admin-card__actions">
                    <button
                      type="button"
                      className={`switch${voucher.active ? ' is-on' : ''}`}
                      role="switch"
                      aria-checked={Boolean(voucher.active)}
                      aria-label={`${voucher.active ? 'Tạm dừng' : 'Bật'} mã ${voucher.code}`}
                      onClick={() => handleToggleActive(voucher)}
                      disabled={togglingId === voucher.id}
                    >
                      <span />
                    </button>
                    <span className="voucher-admin-card__switch-label">{voucher.active ? 'Đang bật' : 'Đang tắt'}</span>
                    <div className="voucher-admin-card__buttons">
                      <button type="button" className="btn btn--outline btn--xs" onClick={() => openEditForm(voucher)}>
                        <IconEdit size={15} /> Sửa
                      </button>
                      <button type="button" className="icon-btn icon-btn--danger" onClick={() => setDeleteTarget(voucher)} aria-label={`Xóa mã ${voucher.code}`} title="Xóa mã">
                        <IconTrash size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editingVoucher ? `Chỉnh sửa mã ${editingVoucher.code}` : 'Thêm mã giảm giá mới'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={closeForm} disabled={saving}>
              Hủy
            </button>
            <button type="submit" form="voucher-form" className="btn btn--primary" disabled={saving}>
              {saving ? 'Đang lưu...' : editingVoucher ? 'Lưu thay đổi' : 'Tạo mã giảm giá'}
            </button>
          </>
        }
      >
        <form id="voucher-form" className="voucher-form" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="voucher-code">Mã giảm giá *</label>
              <input
                id="voucher-code"
                type="text"
                className={`input input--uppercase${formErrors.code ? ' is-invalid' : ''}`}
                value={form.code}
                onChange={(event) => updateForm('code', event.target.value.toUpperCase().replace(/\s+/g, ''))}
                placeholder="Ví dụ: SUMMER20"
                maxLength={20}
                disabled={Boolean(editingVoucher)}
              />
              {formErrors.code ? (
                <p className="form-error">{formErrors.code}</p>
              ) : (
                <small className="form-hint">Khách hàng nhập mã này ở bước đặt phòng. Chỉ gồm chữ và số, không dấu.</small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="voucher-type">Loại giảm giá *</label>
              <div className="select-wrap">
                <select
                  id="voucher-type"
                  className="input"
                  value={form.type}
                  onChange={(event) => updateForm('type', event.target.value)}
                >
                  <option value="percent">Giảm theo phần trăm (%)</option>
                  <option value="fixed">Giảm số tiền cố định (₫)</option>
                </select>
                <IconChevronDown size={16} />
              </div>
            </div>

            <div className="form-group form-group--full">
              <label htmlFor="voucher-description">Mô tả chương trình *</label>
              <textarea
                id="voucher-description"
                className={`input${formErrors.description ? ' is-invalid' : ''}`}
                rows="2"
                maxLength={220}
                value={form.description}
                onChange={(event) => updateForm('description', event.target.value)}
                placeholder="Mô tả ngắn gọn ưu đãi hiển thị cho khách hàng..."
              />
              <small className="form-counter">{form.description.length}/220 ký tự</small>
              {formErrors.description ? <p className="form-error">{formErrors.description}</p> : null}
            </div>

            <div className="form-group">
              <label htmlFor="voucher-value">{form.type === 'percent' ? 'Phần trăm giảm (%) *' : 'Số tiền giảm (₫) *'}</label>
              <input
                id="voucher-value"
                type="number"
                min="1"
                step={form.type === 'percent' ? '1' : '10000'}
                max={form.type === 'percent' ? '100' : undefined}
                className={`input${formErrors.value ? ' is-invalid' : ''}`}
                value={form.value}
                onChange={(event) => updateForm('value', event.target.value)}
              />
              {formErrors.value ? (
                <p className="form-error">{formErrors.value}</p>
              ) : (
                <small className="form-hint">
                  {form.type === 'percent' ? `Giảm ${Number(form.value) || 0}% trên tiền phòng` : `Giảm ${formatCurrency(form.value)} trên tiền phòng`}
                </small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="voucher-min-order">Giá trị đơn tối thiểu (₫)</label>
              <input
                id="voucher-min-order"
                type="number"
                min="0"
                step="100000"
                className={`input${formErrors.minOrder ? ' is-invalid' : ''}`}
                value={form.minOrder}
                onChange={(event) => updateForm('minOrder', event.target.value)}
              />
              {formErrors.minOrder ? (
                <p className="form-error">{formErrors.minOrder}</p>
              ) : (
                <small className="form-hint">{Number(form.minOrder) > 0 ? `Áp dụng cho tiền phòng từ ${formatCurrency(form.minOrder)}` : 'Không yêu cầu giá trị tối thiểu'}</small>
              )}
            </div>

            {form.type === 'percent' ? (
              <div className="form-group">
                <label htmlFor="voucher-max-discount">Mức giảm tối đa (₫)</label>
                <input
                  id="voucher-max-discount"
                  type="number"
                  min="0"
                  step="50000"
                  className={`input${formErrors.maxDiscount ? ' is-invalid' : ''}`}
                  value={form.maxDiscount}
                  onChange={(event) => updateForm('maxDiscount', event.target.value)}
                />
                {formErrors.maxDiscount ? (
                  <p className="form-error">{formErrors.maxDiscount}</p>
                ) : (
                  <small className="form-hint">Nhập 0 nếu không giới hạn mức giảm tối đa.</small>
                )}
              </div>
            ) : (
              <div className="form-group">
                <label htmlFor="voucher-preview">Ưu đãi hiển thị</label>
                <div className="voucher-preview-box">
                  <IconTicket size={18} />
                  <span>{describeVoucher({ ...form, value: Number(form.value) || 0, maxDiscount: Number(form.maxDiscount) || 0 })}</span>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="voucher-quantity">Tổng số lượt sử dụng *</label>
              <input
                id="voucher-quantity"
                type="number"
                min={Math.max(1, Number(form.used) || 0)}
                step="1"
                className={`input${formErrors.quantity ? ' is-invalid' : ''}`}
                value={form.quantity}
                onChange={(event) => updateForm('quantity', event.target.value)}
              />
              {formErrors.quantity ? <p className="form-error">{formErrors.quantity}</p> : <small className="form-hint">Đã dùng {Number(form.used) || 0} lượt.</small>}
            </div>

            <div className="form-group">
              <label htmlFor="voucher-expiry">Ngày hết hạn *</label>
              <input
                id="voucher-expiry"
                type="date"
                className={`input${formErrors.expiryDate ? ' is-invalid' : ''}`}
                value={form.expiryDate}
                onChange={(event) => updateForm('expiryDate', event.target.value)}
              />
              {formErrors.expiryDate ? <p className="form-error">{formErrors.expiryDate}</p> : <small className="form-hint">Mã không thể áp dụng sau ngày này.</small>}
            </div>

            <div className="form-group form-group--full">
              <label className="checkbox-row">
                <input type="checkbox" checked={form.active} onChange={(event) => updateForm('active', event.target.checked)} />
                <span>Kích hoạt áp dụng mã ngay sau khi lưu</span>
              </label>
            </div>
          </div>

          <div className="voucher-preview-box voucher-preview-box--wide">
            <IconCheck size={18} />
            <div>
              <strong>Xem trước ưu đãi</strong>
              <span>
                {describeVoucher({
                  ...form,
                  value: Number(form.value) || 0,
                  maxDiscount: Number(form.maxDiscount) || 0
                })}
                {Number(form.minOrder) > 0 ? ` cho đơn từ ${formatCurrency(form.minOrder)}` : ''}
                {form.expiryDate ? ` • HSD ${formatDate(form.expiryDate)}` : ''}
              </span>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!actionBusy) setDeleteTarget(null);
        }}
        title="Xác nhận xóa mã giảm giá"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeleteTarget(null)} disabled={actionBusy}>
              Giữ lại
            </button>
            <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={actionBusy}>
              {actionBusy ? 'Đang xóa...' : 'Xóa mã'}
            </button>
          </>
        }
      >
        {deleteTarget ? (
          <div className="confirm-body">
            <span className="confirm-icon confirm-icon--danger">
              <IconAlert size={26} />
            </span>
            <p>
              Bạn có chắc muốn xóa mã giảm giá <strong>{deleteTarget.code}</strong>?
            </p>
            <p className="confirm-note">
              Mã sẽ bị xóa khỏi db.json và không thể áp dụng cho các đơn đặt phòng mới. Chỉ có thể xóa mã chưa được sử dụng trong
              đơn đặt phòng nào; nếu mã đã có đơn, hãy tạm dừng mã để ngừng áp dụng.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
