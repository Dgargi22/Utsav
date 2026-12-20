# Utsav Unity Project

This project contains the low-poly isometric Unity environments for the
Christmas and New Year festival layouts. It does not replace the JavaScript
simulation engine or routing algorithms.

## Requirements

- Unity Editor 6000.7.1f1
- No paid packages or paid assets
- Existing repository `blender/fbx` and `shared/venues` data

## License and Editor status

Unity Personal is active for Unity 6000.7.1f1. The Editor successfully
compiled the project, generated both scenes and ran the two EditMode tests.
No paid license or manual activation file is required.

## Open and generate scenes

1. Open the repository's `UtsavUnity` folder in Unity 6000.7.1f1.
2. Wait for asset import.
3. Choose **UTSAV > Build Festival Scenes**.
4. Open:
   - `Assets/UTSAV/Scenes/ChristmasFestival.unity`
   - `Assets/UTSAV/Scenes/NewYearFestival.unity`

Separate menu options are available:

- **UTSAV > Build Christmas Festival**
- **UTSAV > Build New Year Festival**

The scene builder destroys and recreates only the `UTSAV_Generated` root, so
running a menu option repeatedly does not duplicate generated objects.

The scene builder also creates `UtsavBridge`, a `SnapshotReceiver`, a
`UnitySelectionBridge`, a tagged main camera and a non-shadowing directional
light.

## Camera controls

- Left mouse drag: rotate
- Mouse wheel: zoom
- Middle mouse drag or Shift + left drag: pan
- `R`: reset camera
- `T`: top-down mode

The camera clamps to the festival bounds and has configurable minimum and
maximum zoom and pitch limits.

## Coordinate mapping

The venue JSON already declares `world.coordinateSystem = "unity-xz"`.
`CoordinateMapper` maps the JSON position directly:

```text
Unity X = venue position.x
Unity Y = 0 for ground-level navigation
Unity Z = venue position.z
```

The scale is 1 Unity unit = 1 venue meter. The mapping is intentionally
one-to-one; no node IDs or graph edges are changed.

The scene builder creates a cube walkway for every `venue.edges` entry. The
cube length is `edge.distance`, width is `edge.width`, and the rotation follows
the vector from `edge.from` to `edge.to`.

## Snapshot receiver

`SnapshotReceiver.OnMessage(string json)` accepts the actual React bridge
envelope:

```json
{
  "protocol": "utsav.viewport/1",
  "type": "sim.snapshot",
  "payload": {
    "protocol": "utsav.viewport/1",
    "festivalLayout": {},
    "simulationState": {},
    "visitorPositions": [],
    "selectedRoute": {},
    "crowdDensity": [],
    "blockedPathways": [],
    "queuePositions": [],
    "selection": {}
  }
}
```

The receiver also accepts a direct `SnapshotPayload` for local testing.
Samples are available in `Assets/UTSAV/Samples`.

`UtsavWebGL.jslib` sends `unity.ready` and `selection.set` events to React.
The React bridge listens for `window.utsavUnityReady` and
`window.utsavUnitySelection`.

## Runtime components

- `FestivalVisualization`: builds nodes, assets, walkways and markers.
- `SimulationVisualization`: applies routes, density, blocked edges and queues.
- `VisitorMarkerPool`: object-pools up to 200 visitor markers.
- `SnapshotReceiver`: parses and applies `sim.snapshot`.
- `IsometricCameraController`: reusable isometric camera.
- `SelectableMarker`: identifies node and visitor selections.
- `UnitySelectionBridge`: sends node and visitor selections to React.
- `UtsavWebGLBridge`: WebGL JavaScript bridge.

The JavaScript simulation engine remains the source of truth. Unity only
visualizes snapshots and never creates another crowd simulation engine.

The active UTSAV website no longer imports this WebGL bridge or loads Unity
build files. This project remains preserved for possible future use.

## Blender export

The existing Blender objects were re-exported with:

```powershell
blender --background blender/utsav_assets.blend `
  --python blender/export_unity_assets.py -- --out blender
```

The script exports all existing `UTSAV_*` mesh objects to:

- `blender/fbx/common`
- `blender/fbx/christmas`
- `blender/fbx/newyear`

The original `.blend` file is preserved.

## WebGL build

WebGL Build Support is not installed for Unity 6000.7.1f1 on this machine.
The `UTSAV > Build WebGL` menu is implemented, but an actual build cannot run
until the module is installed.

In Unity Hub:

1. Open **Installs**.
2. Find Unity 6000.7.1f1.
3. Open the install menu and choose **Add modules**.
4. Select **WebGL Build Support**.
5. Install and restart Unity.

Then open `UtsavUnity` and choose **UTSAV > Build WebGL**. The output is
written to `UtsavUnity/Builds/WebGL`. Generated WebGL files are ignored by Git
because they can exceed repository size limits. The active frontend does not
copy or load these files.

## Verification performed

- Unity Personal license: active.
- Actual Editor compilation: passed.
- `UTSAV > Build Festival Scenes`: passed.
- Christmas scene: generated, 21 nodes and 27 edges preserved.
- New Year scene: generated, 21 nodes and 27 edges preserved.
- Unity EditMode test harness: 2/2 passed.
- WebGL build support: missing.
- WebGL build: not executed.
