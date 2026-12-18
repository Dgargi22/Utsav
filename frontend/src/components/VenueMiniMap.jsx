// Static SVG preview drawn from venue JSON. Stroke widths are real pathway widths in meters.
const FILL = { entrance: '#34d399', exit: '#fb7185', attraction: '#f1c24b', junction: '#cbd5e1' };

export default function VenueMiniMap({ venue, animate = false, className = '' }) {
  const b = venue.world.bounds;
  const byId = Object.fromEntries(venue.nodes.map((n) => [n.id, n]));
  return (
    <svg viewBox={`${b.minX} ${-b.maxZ} ${b.maxX - b.minX} ${b.maxZ - b.minZ}`} className={className} role="img" aria-label={`${venue.venue.name} layout`}>
      {venue.edges.map((e) => {
        const a = byId[e.from], c = byId[e.to];
        return (
          <line key={e.id} x1={a.position.x} y1={-a.position.z} x2={c.position.x} y2={-c.position.z}
            stroke="#e9dfc3" strokeOpacity=".55" strokeWidth={e.width} strokeLinecap="round"
            pathLength="1" strokeDasharray={animate ? 1 : undefined} className={animate ? 'animate-draw' : undefined} />
        );
      })}
      {venue.nodes.map((n) => (
        <circle key={n.id} cx={n.position.x} cy={-n.position.z} r={n.type === 'junction' ? 1.1 : n.type === 'attraction' ? 3 : 2.4} fill={FILL[n.type]} />
      ))}
    </svg>
  );
}
