import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400" aria-label="Utsav home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#141d44" stroke="#eab938" strokeOpacity=".5" />
        <path d="M16 5l2.8 7.2L26 16l-7.2 2.8L16 27l-2.8-8.2L6 16l7.2-3.8z" fill="#eab938" />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight text-ivory-50">Utsav</span>
    </Link>
  );
}
