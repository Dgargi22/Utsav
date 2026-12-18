import Canvas2DViewport from './Canvas2DViewport.jsx';
import UnityViewport from './UnityViewport.jsx';

const IMPLEMENTATIONS = { canvas2d: Canvas2DViewport, unity: UnityViewport };

/**
 * Replaceable simulation viewport. Props contract (shared by every implementation):
 *   venue, engine?, closedEdgeIds?, selection?, onSelect?, highlightNodeIds?, routeNodeIds?,
 *   showGraph?, showLabels?, showAgents?, interactive?, className?
 * It only reads engine frames; it never mutates simulation state.
 */
export default function SimulationViewport({ renderer = 'canvas2d', ...props }) {
  const Impl = IMPLEMENTATIONS[renderer] ?? Canvas2DViewport;
  return <Impl {...props} />;
}
