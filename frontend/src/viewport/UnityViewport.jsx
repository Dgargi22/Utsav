import { useMemo } from 'react';
import { Box } from 'lucide-react';
import { UnityBridge } from './unityBridge.js';

// Placeholder with the same props as Canvas2DViewport. Unity WebGL integration is postponed;
// when added, connect `bridge` to the Unity instance and forward engine frames with bridge.pushFrame().
export default function UnityViewport({ venue, className = '' }) {
  const bridge = useMemo(() => new UnityBridge(), []);
  return (
    <div className={`grid place-items-center rounded-xl bg-midnight-950 p-8 text-center ${className}`}>
      <div>
        <Box className="mx-auto mb-3 text-gold-400" />
        <p className="font-semibold">Unity WebGL viewport not connected</p>
        <p className="mt-1 text-sm text-ivory-300/70">
          {venue.venue.name} will stream over the utsav.viewport/1 protocol (bridge {bridge.connected ? 'connected' : 'idle'}).
        </p>
      </div>
    </div>
  );
}
