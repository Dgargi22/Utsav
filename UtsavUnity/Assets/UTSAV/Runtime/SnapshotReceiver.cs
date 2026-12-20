using UnityEngine;

namespace Utsav.Unity.Runtime
{
    public sealed class SnapshotReceiver : MonoBehaviour
    {
        [SerializeField] private FestivalVisualization festival;
        [SerializeField] private SimulationVisualization simulation;
        [SerializeField] private bool buildLayoutFromSnapshot = true;

        private void Awake()
        {
            if (festival == null) festival = GetComponent<FestivalVisualization>();
            if (simulation == null) simulation = GetComponent<SimulationVisualization>();
        }

        public void Configure(FestivalVisualization festivalVisualization, SimulationVisualization simulationVisualization)
        {
            festival = festivalVisualization;
            simulation = simulationVisualization;
        }

        public void OnMessage(string json)
        {
            if (string.IsNullOrWhiteSpace(json))
            {
                Debug.LogWarning("UTSAV snapshot message was empty.");
                return;
            }

            try
            {
                var envelope = JsonUtility.FromJson<ViewportEnvelope>(json);
                if (envelope?.type == "viewport.ready")
                {
                    UtsavWebGLBridge.SendReady();
                    return;
                }
                SnapshotPayload payload = null;
                if (envelope != null && envelope.type == "sim.snapshot")
                {
                    payload = envelope.payload;
                }
                else
                {
                    payload = JsonUtility.FromJson<SnapshotPayload>(json);
                }

                if (payload == null)
                {
                    Debug.LogError("UTSAV snapshot payload could not be parsed.");
                    return;
                }

                if (buildLayoutFromSnapshot && payload.festivalLayout != null && festival != null &&
                    (festival.Layout == null || festival.Layout.venue.id != payload.festivalLayout.venue.id))
                {
                    festival.Build(payload.festivalLayout);
                }
                simulation?.Apply(payload);
            }
            catch (System.Exception exception)
            {
                Debug.LogError($"UTSAV snapshot parsing failed: {exception.Message}");
            }
        }
    }
}
