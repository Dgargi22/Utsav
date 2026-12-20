using UnityEngine;

namespace Utsav.Unity.Runtime
{
    [RequireComponent(typeof(Camera))]
    public sealed class IsometricCameraController : MonoBehaviour
    {
        [SerializeField] private Vector3 target = Vector3.zero;
        [SerializeField] private float yaw = 45f;
        [SerializeField] private float pitch = 52f;
        [SerializeField] private float distance = 90f;
        [SerializeField] private float minDistance = 20f;
        [SerializeField] private float maxDistance = 180f;
        [SerializeField] private float minPitch = 25f;
        [SerializeField] private float maxPitch = 82f;
        [SerializeField] private float rotationSpeed = 170f;
        [SerializeField] private float panSpeed = 0.12f;
        [SerializeField] private float zoomSpeed = 8f;
        [SerializeField] private float smoothing = 12f;
        [SerializeField] private Vector2 minBounds = new Vector2(-100f, -100f);
        [SerializeField] private Vector2 maxBounds = new Vector2(100f, 100f);

        private Vector3 desiredTarget;
        private float desiredYaw;
        private float desiredPitch;
        private float desiredDistance;

        private void Awake()
        {
            desiredTarget = target;
            desiredYaw = yaw;
            desiredPitch = pitch;
            desiredDistance = distance;
        }

        private void LateUpdate()
        {
            HandleInput();
            target = Vector3.Lerp(target, desiredTarget, 1f - Mathf.Exp(-smoothing * Time.unscaledDeltaTime));
            yaw = Mathf.LerpAngle(yaw, desiredYaw, 1f - Mathf.Exp(-smoothing * Time.unscaledDeltaTime));
            pitch = Mathf.Lerp(pitch, desiredPitch, 1f - Mathf.Exp(-smoothing * Time.unscaledDeltaTime));
            distance = Mathf.Lerp(distance, desiredDistance, 1f - Mathf.Exp(-smoothing * Time.unscaledDeltaTime));

            var rotation = Quaternion.Euler(pitch, yaw, 0f);
            transform.position = target - rotation * Vector3.forward * distance;
            transform.rotation = rotation;
        }

        public void Configure(BoundsData bounds)
        {
            if (bounds == null) return;
            minBounds = new Vector2(bounds.minX, bounds.minZ);
            maxBounds = new Vector2(bounds.maxX, bounds.maxZ);
            desiredTarget = new Vector3((bounds.minX + bounds.maxX) * 0.5f, 0f, (bounds.minZ + bounds.maxZ) * 0.5f);
            target = desiredTarget;
        }

        public void ResetCamera()
        {
            desiredTarget = Vector3.zero;
            desiredYaw = 45f;
            desiredPitch = 52f;
            desiredDistance = 90f;
        }

        public void SetTopDown()
        {
            desiredPitch = 89f;
            desiredYaw = 0f;
        }

        private void HandleInput()
        {
            if (Input.GetMouseButton(0))
            {
                desiredYaw += Input.GetAxis("Mouse X") * rotationSpeed * Time.unscaledDeltaTime;
                desiredPitch -= Input.GetAxis("Mouse Y") * rotationSpeed * Time.unscaledDeltaTime;
                desiredPitch = Mathf.Clamp(desiredPitch, minPitch, maxPitch);
            }

            if (Input.GetMouseButton(2) || (Input.GetMouseButton(0) && Input.GetKey(KeyCode.LeftShift)))
            {
                var right = transform.right;
                var forward = Vector3.Cross(right, Vector3.up).normalized;
                desiredTarget -= right * Input.GetAxis("Mouse X") * panSpeed;
                desiredTarget -= forward * Input.GetAxis("Mouse Y") * panSpeed;
                ClampTarget();
            }

            var scroll = Input.mouseScrollDelta.y;
            if (Mathf.Abs(scroll) > 0.01f)
            {
                desiredDistance -= scroll * zoomSpeed;
                desiredDistance = Mathf.Clamp(desiredDistance, minDistance, maxDistance);
            }

            if (Input.GetKeyDown(KeyCode.R)) ResetCamera();
            if (Input.GetKeyDown(KeyCode.T)) SetTopDown();
        }

        private void ClampTarget()
        {
            desiredTarget.x = Mathf.Clamp(desiredTarget.x, minBounds.x, maxBounds.x);
            desiredTarget.z = Mathf.Clamp(desiredTarget.z, minBounds.y, maxBounds.y);
        }
    }
}
