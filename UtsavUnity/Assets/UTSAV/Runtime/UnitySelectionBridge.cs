using UnityEngine;

namespace Utsav.Unity.Runtime
{
    public sealed class UnitySelectionBridge : MonoBehaviour
    {
        [SerializeField] private float maxDistance = 500f;

        private void Update()
        {
            if (!Input.GetMouseButtonDown(0)) return;
            var camera = Camera.main;
            if (camera == null) return;
            var ray = camera.ScreenPointToRay(Input.mousePosition);
            if (!Physics.Raycast(ray, out var hit, maxDistance)) return;
            var marker = hit.collider.GetComponent<SelectableMarker>();
            if (marker == null || string.IsNullOrEmpty(marker.Id)) return;
            UtsavWebGLBridge.SendSelection(marker.SelectionType, marker.Id);
        }
    }
}
