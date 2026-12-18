import { Link, NavLink } from 'react-router-dom';
import Logo from './Logo.jsx';

export function Navbar() {
  const link = ({ isActive }) => `rounded-lg px-3 py-2 text-sm transition hover:text-gold-300 ${isActive ? 'text-gold-300' : 'text-ivory-200'}`;
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-midnight-950/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1" aria-label="Main">
          <NavLink to="/" end className={link}>Home</NavLink>
          <NavLink to="/festivals" className={link}>Festivals</NavLink>
          <Link to="/festivals" className="btn-gold ml-2 hidden sm:inline-flex">Start planning</Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 py-8 text-center text-sm text-ivory-300/60">
      Utsav - venue graph, crowd simulation and planning for festivals.
    </footer>
  );
}
