using System.Collections.Generic;
using UnityEngine;

namespace Utsav.Unity.Runtime
{
    public sealed class VisitorMarkerPool : MonoBehaviour
    {
        [SerializeField] private int capacity = 200;
        [SerializeField] private float markerScale = 0.32f;

        private readonly List<Transform> markers = new List<Transform>();
        private readonly List<Renderer> renderers = new List<Renderer>();
        private readonly List<Vector3> targetPositions = new List<Vector3>();
        private readonly List<Quaternion> targetRotations = new List<Quaternion>();
        private readonly List<SelectableMarker> selectableMarkers = new List<SelectableMarker>();
        private Material normalMaterial;
        private Material selectedMaterial;

        private void Awake()
        {
            Initialize();
        }

        public void Initialize()
        {
            if (markers.Count > 0) return;
            normalMaterial = CreateMaterial(new Color(0.15f, 0.52f, 1f));
            selectedMaterial = CreateMaterial(new Color(1f, 0.72f, 0.12f));
            for (int i = 0; i < capacity; i++)
            {
                var marker = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                marker.name = $"Visitor_{i:D3}";
                marker.transform.SetParent(transform, false);
                marker.transform.localScale = Vector3.one * markerScale;
                marker.SetActive(false);
                var selectable = marker.AddComponent<SelectableMarker>();
                selectable.Configure("visitor", string.Empty);
                markers.Add(marker.transform);
                renderers.Add(marker.GetComponent<Renderer>());
                targetPositions.Add(marker.transform.position);
                targetRotations.Add(marker.transform.rotation);
                selectableMarkers.Add(selectable);
            }
        }

        public void Apply(VisitorPositionData[] visitors, string selectedVisitorId)
        {
            Initialize();
            int count = visitors?.Length ?? 0;
            for (int i = 0; i < markers.Count; i++)
            {
                var active = i < count;
                markers[i].gameObject.SetActive(active);
                if (!active) continue;
                targetPositions[i] = CoordinateMapper.ToUnity(visitors[i].position, 0.25f);
                targetRotations[i] = Quaternion.Euler(0f, -visitors[i].headingRad * Mathf.Rad2Deg, 0f);
                selectableMarkers[i].Configure("visitor", visitors[i].id);
                renderers[i].sharedMaterial = visitors[i].id == selectedVisitorId
                    ? selectedMaterial
                    : normalMaterial;
            }
        }

        private void LateUpdate()
        {
            float alpha = 1f - Mathf.Exp(-10f * Time.unscaledDeltaTime);
            for (int i = 0; i < markers.Count; i++)
            {
                if (!markers[i].gameObject.activeSelf) continue;
                markers[i].position = Vector3.Lerp(markers[i].position, targetPositions[i], alpha);
                markers[i].rotation = Quaternion.Slerp(markers[i].rotation, targetRotations[i], alpha);
            }
        }

        private static Material CreateMaterial(Color color)
        {
            var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard") ?? Shader.Find("Diffuse");
            var material = new Material(shader) { color = color };
            return material;
        }
    }
}
