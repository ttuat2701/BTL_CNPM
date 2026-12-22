import { Link } from 'react-router-dom';

export default function Logo({ light = false, to = '/' }) {
  return (
    <Link to={to} className={`brand${light ? ' brand--light' : ''}`} aria-label="Mộc Lan Grand - Trang chủ">
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="42" height="42" fill="none">
          <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M24 35c-4.8-2.6-8-6.2-8-10.2 0-2.7 1.8-4.7 4.2-4.7 1.7 0 3.1.9 3.8 2.3.7-1.4 2.1-2.3 3.8-2.3 2.4 0 4.2 2 4.2 4.7 0 4-3.2 7.6-8 10.2Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M24 35V21.5M24 24c-2.2-2.7-4.9-4.1-7.5-4.2M24 24c2.2-2.7 4.9-4.1 7.5-4.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M19 38.2h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
      <span className="brand__text">
        <strong>MỘC LAN</strong>
        <em>GRAND HOTEL &amp; RESORT</em>
      </span>
    </Link>
  );
}
