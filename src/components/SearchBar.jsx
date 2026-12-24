import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROOM_TYPES, validateStayDates } from '../utils/booking';
import { addDays, todayISO } from '../utils/format';
import { IconCalendar, IconChevronDown, IconSearch, IconUsers } from './Icons';

export default function SearchBar() {
  const navigate = useNavigate();
  const today = todayISO();
  const [checkIn, setCheckIn] = useState(addDays(today, 1));
  const [checkOut, setCheckOut] = useState(addDays(today, 3));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [roomType, setRoomType] = useState('');
  const [error, setError] = useState('');

  const handleCheckInChange = (value) => {
    setError('');
    setCheckIn(value);
    if (value && checkOut <= value) {
      setCheckOut(addDays(value, 1));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const dateError = validateStayDates(checkIn, checkOut);
    if (dateError) {
      setError(dateError);
      return;
    }
    const params = new URLSearchParams();
    params.set('checkIn', checkIn);
    params.set('checkOut', checkOut);
    params.set('adults', String(adults));
    params.set('children', String(children));
    if (roomType) params.set('type', roomType);
    navigate(`/rooms?${params.toString()}`);
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit} noValidate>
      <div className="search-bar__grid">
        <div className="search-field">
          <label htmlFor="home-checkin">
            <IconCalendar size={15} /> Nhận phòng
          </label>
          <input
            id="home-checkin"
            type="date"
            value={checkIn}
            min={today}
            onChange={(event) => handleCheckInChange(event.target.value)}
          />
        </div>

        <div className="search-field">
          <label htmlFor="home-checkout">
            <IconCalendar size={15} /> Trả phòng
          </label>
          <input
            id="home-checkout"
            type="date"
            value={checkOut}
            min={checkIn ? addDays(checkIn, 1) : addDays(today, 1)}
            onChange={(event) => {
              setError('');
              setCheckOut(event.target.value);
            }}
          />
        </div>

        <div className="search-field search-field--guests">
          <label>
            <IconUsers size={15} /> Số khách
          </label>
          <div className="search-guests">
            <div className="search-guests__item">
              <span>Người lớn</span>
              <div className="mini-select">
                <select aria-label="Số người lớn" value={adults} onChange={(event) => setAdults(Number(event.target.value))}>
                  {[1, 2, 3, 4, 5, 6].map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
                <IconChevronDown size={14} />
              </div>
            </div>
            <div className="search-guests__item">
              <span>Trẻ em</span>
              <div className="mini-select">
                <select aria-label="Số trẻ em" value={children} onChange={(event) => setChildren(Number(event.target.value))}>
                  {[0, 1, 2, 3, 4].map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
                <IconChevronDown size={14} />
              </div>
            </div>
          </div>
        </div>

        <div className="search-field">
          <label htmlFor="home-type">
            <IconSearch size={15} /> Loại phòng
          </label>
          <div className="select-wrap">
            <select id="home-type" value={roomType} onChange={(event) => setRoomType(event.target.value)}>
              <option value="">Tất cả hạng phòng</option>
              {ROOM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <IconChevronDown size={16} />
          </div>
        </div>

        <button type="submit" className="btn btn--primary search-bar__submit">
          <IconSearch size={18} /> Tìm phòng trống
        </button>
      </div>
      {error ? <p className="search-bar__error">{error}</p> : null}
    </form>
  );
}
