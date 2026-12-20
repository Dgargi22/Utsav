using System.Collections.Generic;
using UnityEngine;

namespace Utsav.Unity.Runtime
{
    public sealed class SimulationVisualization : MonoBehaviour
    {
        [SerializeField] private FestivalVisualization festival;
        [SerializeField] private VisitorMarkerPool visitors;
        [SerializeField] private LineRenderer routeRenderer;
        [SerializeField] private float routeHeight = 0.35f;

        private readonly List<Transform> queueMarkers = new List<Transform>();
        private readonly List<LineRenderer> alternativeRouteRenderers = new List<LineRenderer>();
        private Material queueMaterial;

        private void Awake()
        {
            if (festival == null) festival = GetComponent<FestivalVisualization>();
            if (visitors == null) visitors = GetComponentInChildren<VisitorMarkerPool>();
            EnsureRouteRenderer();
            EnsureQueueMaterial();
        }

        public void Apply(SnapshotPayload snapshot)
        {
            if (snapshot == null) return;
            if (festival == null) festival = GetComponent<FestivalVisualization>();
            if (visitors == null) visitors = GetComponentInChildren<VisitorMarkerPool>();
            EnsureRouteRenderer();
            EnsureQueueMaterial();

            var selectedVisitor = snapshot.selection?.type == "visitor" ? snapshot.selection.id : null;
            visitors?.Apply(snapshot.visitorPositions, selectedVisitor);
            ApplyCrowd(snapshot);
            ApplyRoute(snapshot.selectedRoute);
            ApplyAlternativeRoutes(snapshot.alternativeRoutes);
            ApplyQueues(snapshot.queuePositions);
        }

        private void ApplyCrowd(SnapshotPayload snapshot)
        {
            if (festival == null) return;
            var blocked = snapshot.blockedPathways ?? new string[0];
            festival.SetBlockedPathways(blocked);
            if (snapshot.crowdDensity == null) return;
            for (int i = 0; i < snapshot.crowdDensity.Length; i++)
            {
                var density = snapshot.crowdDensity[i];
                var isBlocked = false;
                for (int j = 0; j < blocked.Length; j++)
                {
                    if (blocked[j] == density.edgeId)
                    {
                        isBlocked = true;
                        break;
                    }
                }
                festival.SetEdgeState(density.edgeId, density.congestion, isBlocked);
            }
        }

        private void ApplyRoute(SelectedRouteData route)
        {
            if (routeRenderer == null || festival == null) return;
            var nodes = route?.nodeIds;
            if (nodes == null || nodes.Length == 0)
            {
                routeRenderer.positionCount = 0;
                return;
            }
            routeRenderer.positionCount = nodes.Length;
            for (int i = 0; i < nodes.Length; i++)
            {
                if (festival.TryGetNode(nodes[i], out var node))
                {
                    routeRenderer.SetPosition(i, node.position + Vector3.up * routeHeight);
                }
            }
        }

        private void ApplyAlternativeRoutes(AlternativeRouteData[] routes)
            {
                int count = routes?.Length ?? 0;
                EnsureAlternativeRenderers(count);
                for (int i = 0; i < alternativeRouteRenderers.Count; i++)
                {
                    var active = i < count;
                    alternativeRouteRenderers[i].gameObject.SetActive(active);
                    if (!active) continue;
                    ApplyRouteLine(alternativeRouteRenderers[i], routes[i]?.nodeIds);
                }
            }

            private void ApplyRouteLine(LineRenderer renderer, string[] nodes)
            {
                if (festival == null || nodes == null || nodes.Length == 0)
                {
                    renderer.positionCount = 0;
                    return;
                }
                renderer.positionCount = nodes.Length;
                for (int i = 0; i < nodes.Length; i++)
                {
                    if (festival.TryGetNode(nodes[i], out var node))
                    {
                        renderer.SetPosition(i, node.position + Vector3.up * routeHeight);
                    }
                }
            }

            private void EnsureAlternativeRenderers(int count)
            {
                while (alternativeRouteRenderers.Count < count)
                {
                    var routeObject = new GameObject($"Alternative Route {alternativeRouteRenderers.Count + 1}");
                    routeObject.transform.SetParent(transform, false);
                    var renderer = routeObject.AddComponent<LineRenderer>();
                    renderer.startWidth = 0.12f;
                    renderer.endWidth = 0.12f;
                    renderer.material = CreateMaterial(new Color(0.1f, 0.85f, 0.95f));
                    renderer.positionCount = 0;
                    alternativeRouteRenderers.Add(renderer);
                }
            }

        private void ApplyQueues(QueuePositionData[] queues)
        {
            EnsureQueueMarkers(queues?.Length ?? 0);
            for (int i = 0; i < queueMarkers.Count; i++)
            {
                var active = queues != null && i < queues.Length;
                queueMarkers[i].gameObject.SetActive(active);
                if (!active || festival == null) continue;
                if (festival.TryGetNode(queues[i].nodeId, out var node))
                {
                    queueMarkers[i].position = node.position + Vector3.up * 0.55f;
                    queueMarkers[i].localScale = Vector3.one * Mathf.Clamp(0.28f + queues[i].count * 0.04f, 0.28f, 1.2f);
                }
            }
        }

        private void EnsureRouteRenderer()
        {
            if (routeRenderer != null) return;
            var routeObject = new GameObject("Selected Route");
            routeObject.transform.SetParent(transform, false);
            routeRenderer = routeObject.AddComponent<LineRenderer>();
            routeRenderer.startWidth = 0.18f;
            routeRenderer.endWidth = 0.18f;
            routeRenderer.material = CreateMaterial(new Color(1f, 0.72f, 0.12f));
            routeRenderer.positionCount = 0;
        }

        private void EnsureQueueMaterial()
        {
            if (queueMaterial != null) return;
            queueMaterial = CreateMaterial(new Color(0.95f, 0.33f, 0.08f));
        }

        private void EnsureQueueMarkers(int count)
        {
            while (queueMarkers.Count < count)
            {
                var marker = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                marker.name = $"Queue_{queueMarkers.Count:D2}";
                marker.transform.SetParent(transform, false);
                marker.GetComponent<Renderer>().sharedMaterial = queueMaterial;
                var collider = marker.GetComponent<Collider>();
                if (collider != null) Destroy(collider);
                queueMarkers.Add(marker.transform);
            }
        }

        private static Material CreateMaterial(Color color)
        {
            var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard") ?? Shader.Find("Diffuse");
            return new Material(shader) { color = color };
        }
    }
}
