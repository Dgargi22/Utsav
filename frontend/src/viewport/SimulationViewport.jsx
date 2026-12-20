import Canvas2DViewport from './Canvas2DViewport.jsx';

/**
 * Interactive simulation viewport. Props contract:
 *   venue, engine?, closedEdgeIds?, selection?, onSelect?, highlightNodeIds?, routeNodeIds?,
 *   showGraph?, showLabels?, showAgents?, interactive?, className?
 * It only reads engine frames; it never mutates simulation state.
 */
export default function SimulationViewport(props) {
  return (
    <div className="relative">
      <Canvas2DViewport {...props} />
    </div>
  );
}
