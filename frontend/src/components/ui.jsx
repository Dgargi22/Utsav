const TONES = {
  gold: 'bg-gold-400/15 text-gold-200 ring-gold-400/30',
  emerald: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30',
  slate: 'bg-white/5 text-ivory-200 ring-white/15',
  rose: 'bg-rose-400/10 text-rose-300 ring-rose-400/30',
};
export const Badge = ({ tone = 'gold', children }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}>{children}</span>
);
export const Card = ({ className = '', children }) => (
  <div className={`festival-card rounded-2xl border border-white/10 bg-midnight-900/75 shadow-xl shadow-black/15 ${className}`}>{children}</div>
);
export const StatCard = ({ icon: Icon, label, value, hint }) => (
  <Card className="ornament-stat p-4">
    <div className="ornament-icon">{Icon && <Icon size={18} />}</div>
    <p className="mt-2 text-xs uppercase tracking-[0.16em] text-ivory-300/70">{label}</p>
    <p className="mt-1 font-display text-3xl font-semibold text-ivory-50">{value}</p>
    {hint && <p className="mt-1 max-w-[12rem] text-xs leading-snug text-ivory-300/60">{hint}</p>}
  </Card>
);
export const SectionHeading = ({ title, eyebrow, children }) => (
  <div className="mb-5 max-w-2xl">
    {eyebrow && <p className="panel-kicker mb-2">{eyebrow}</p>}
    <h2 className="font-display text-2xl font-semibold text-ivory-50 sm:text-3xl">{title}</h2>
    {children && <p className="mt-2 leading-relaxed text-ivory-300/80">{children}</p>}
  </div>
);
export const EmptyState = ({ icon: Icon, title, children }) => (
  <div className="grid place-items-center rounded-xl border border-dashed border-white/15 px-6 py-10 text-center">
    <div>
      {Icon && <Icon className="mx-auto mb-3 text-gold-400/80" />}
      <p className="font-semibold text-ivory-100">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ivory-300/70">{children}</p>
    </div>
  </div>
);
