import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

const SNOW = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  x: (index * 37) % 100,
  size: 3 + (index % 5),
  delay: -(index * 0.73),
  duration: 10 + (index % 7),
}));

const CONFETTI = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  x: (index * 43) % 100,
  delay: -(index * 0.61),
  duration: 8 + (index % 6),
  hue: index % 3,
}));

export default function FestivalBackground({
  festivalId,
  compact = false,
  fixed = false,
  className = '',
}) {
  const selectedFestivalId = useSelector((state) => state.festival.selectedFestivalId);
  const animationsEnabled = useSelector((state) => state.ui.animationsEnabled);
  const [tabHidden, setTabHidden] = useState(false);
  const id = festivalId || selectedFestivalId || 'christmas-market';
  const isNewYear = id === 'new-year-celebration';

  useEffect(() => {
    const update = () => setTabHidden(document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  const classes = [
    'festival-background',
    fixed ? 'festival-background--fixed' : 'festival-background--contained',
    compact ? 'festival-background--compact' : '',
    isNewYear ? 'festival-background--new-year' : 'festival-background--christmas',
    !animationsEnabled || tabHidden ? 'is-paused' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={classes} aria-hidden="true">
      <div className="festival-sky-glow" />
      {isNewYear ? (
        <>
          <div className="new-year-orbit new-year-orbit--one" />
          <div className="new-year-orbit new-year-orbit--two" />
          <div className="new-year-countdown"><span>12</span></div>
          <div className="firework firework--one"><i /><i /><i /><i /><i /><i /></div>
          <div className="firework firework--two"><i /><i /><i /><i /><i /><i /></div>
          <div className="firework firework--three"><i /><i /><i /><i /><i /><i /></div>
          <div className="new-year-particles">
            {CONFETTI.map((piece) => (
              <i
                key={piece.id}
                className={`confetti confetti--${piece.hue}`}
                style={{
                  '--x': `${piece.x}%`,
                  '--delay': `${piece.delay}s`,
                  '--duration': `${piece.duration}s`,
                }}
              />
            ))}
          </div>
          <div className="champagne-bubbles"><i /><i /><i /><i /><i /></div>
        </>
      ) : (
        <>
          <div className="christmas-moon" />
          <div className="christmas-stars">
            {Array.from({ length: 12 }, (_, index) => <i key={index} />)}
          </div>
          <div className="christmas-lights">
            {Array.from({ length: 10 }, (_, index) => <i key={index} />)}
          </div>
          <svg className="santa-sleigh" viewBox="0 0 220 80" role="presentation">
            <path d="M44 50c23 19 55 16 73-2 10-10 20-13 34-8" fill="none" stroke="currentColor" strokeWidth="3" />
            <path d="M39 55h61c-4 13-18 18-30 17-14-1-23-7-31-17Z" fill="#b91c1c" />
            <path d="M72 44c8-18 24-26 43-23l17 21-42 10Z" fill="#f8fafc" />
            <circle cx="113" cy="25" r="9" fill="#f8fafc" />
            <path d="M104 22l22-7-7 18Z" fill="#b91c1c" />
            <path d="M157 43c22-15 35-14 47-5" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="166" cy="37" r="7" fill="#9a6b43" /><circle cx="190" cy="32" r="7" fill="#9a6b43" />
          </svg>
          <div className="snowfall">
            {SNOW.map((flake) => (
              <i
                key={flake.id}
                style={{
                  '--x': `${flake.x}%`,
                  '--size': `${flake.size}px`,
                  '--delay': `${flake.delay}s`,
                  '--duration': `${flake.duration}s`,
                }}
              />
            ))}
          </div>
          <div className="christmas-trees">
            <svg viewBox="0 0 100 160"><path d="M50 8 15 70h24L8 125h84L61 70h24Z" fill="#174a35" /><path d="M46 125h8v28h-8Z" fill="#6b4423" /><circle cx="50" cy="53" r="4" fill="#f4c95d" /><circle cx="36" cy="89" r="4" fill="#d62929" /><circle cx="65" cy="101" r="4" fill="#f8fafc" /></svg>
            <svg viewBox="0 0 100 160"><path d="M50 8 15 70h24L8 125h84L61 70h24Z" fill="#0f3b2b" /><path d="M46 125h8v28h-8Z" fill="#6b4423" /><circle cx="50" cy="53" r="4" fill="#f4c95d" /><circle cx="36" cy="89" r="4" fill="#d62929" /><circle cx="65" cy="101" r="4" fill="#f8fafc" /></svg>
          </div>
        </>
      )}
    </div>
  );
}
