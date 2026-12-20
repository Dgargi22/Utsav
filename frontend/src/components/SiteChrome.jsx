import { Link, NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Pause, Sparkles } from 'lucide-react';
import Logo from './Logo.jsx';
import { toggleAnimations } from '../features/ui/uiSlice.js';

export function Navbar() {
  const dispatch = useDispatch();
  const animationsEnabled = useSelector((state) => state.ui.animationsEnabled);
  const link = ({ isActive }) => `rounded-lg px-3 py-2 text-sm transition hover:text-gold-300 ${isActive ? 'text-gold-300' : 'text-ivory-200'}`;
  return (
    <header className="festival-nav sticky top-0 z-30 border-b border-white/10 bg-midnight-950/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1" aria-label="Main">
          <NavLink to="/festivals" end className={link}>Festivals</NavLink>
          <button
            type="button"
            className="ml-1 grid h-10 w-10 place-items-center rounded-full border border-white/15 text-ivory-100 transition hover:border-gold-400"
            onClick={() => dispatch(toggleAnimations())}
            aria-label={animationsEnabled ? 'Turn festival animations off' : 'Turn festival animations on'}
            aria-pressed={animationsEnabled}
            title={animationsEnabled ? 'Pause festival animations' : 'Play festival animations'}
          >
            {animationsEnabled ? <Sparkles size={16} /> : <Pause size={16} />}
          </button>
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
