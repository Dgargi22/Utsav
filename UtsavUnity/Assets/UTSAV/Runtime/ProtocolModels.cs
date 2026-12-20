using System;

namespace Utsav.Unity.Runtime
{
    [Serializable]
    public sealed class ViewportEnvelope
    {
        public string protocol;
        public string type;
        public SnapshotPayload payload;
    }

    [Serializable]
    public sealed class SnapshotPayload
    {
        public string protocol;
        public FestivalLayoutData festivalLayout;
        public SimulationStateData simulationState;
        public VisitorPositionData[] visitorPositions;
        public SelectedRouteData selectedRoute;
        public AlternativeRouteData[] alternativeRoutes;
        public CrowdDensityData[] crowdDensity;
        public string[] blockedPathways;
        public QueuePositionData[] queuePositions;
        public SelectionData selection;
    }

    [Serializable]
    public sealed class FestivalLayoutData
    {
        public string schemaVersion;
        public int venueRevision;
        public VenueData venue;
        public WorldData world;
        public DefaultsData defaults;
        public NodeData[] nodes;
        public EdgeData[] edges;
        public AttractionData[] attractions;
    }

    [Serializable]
    public sealed class VenueData
    {
        public string id;
        public string name;
        public string festivalType;
        public string tagline;
        public string description;
        public ThemeData theme;
    }

    [Serializable]
    public sealed class ThemeData
    {
        public string primary;
        public string accent;
    }

    [Serializable]
    public sealed class WorldData
    {
        public string units;
        public string coordinateSystem;
        public BoundsData bounds;
    }

    [Serializable]
    public sealed class BoundsData
    {
        public float minX;
        public float maxX;
        public float minZ;
        public float maxZ;
    }

    [Serializable]
    public sealed class DefaultsData
    {
        public float maxDensityPerM2;
        public float freeWalkSpeedMps;
        public float specificFlowPerMeterSecond;
    }

    [Serializable]
    public sealed class NodeData
    {
        public string id;
        public string type;
        public string name;
        public PositionData position;
        public float capacity;
        public bool accessible;
        public AssetReferenceData assetRef;
        public string attractionId;
    }

    [Serializable]
    public sealed class EdgeData
    {
        public string id;
        public string from;
        public string to;
        public float distance;
        public float width;
        public float capacity;
        public float flowCapacity;
        public bool accessible;
        public bool blocked;
        public bool bidirectional;
    }

    [Serializable]
    public sealed class AttractionData
    {
        public string id;
        public string nodeId;
        public string type;
        public string name;
        public float capacity;
        public DwellSecondsData dwellSeconds;
        public float popularity;
        public AssetReferenceData assetRef;
    }

    [Serializable]
    public sealed class DwellSecondsData
    {
        public float min;
        public float max;
    }

    [Serializable]
    public sealed class AssetReferenceData
    {
        public string category;
        public string name;
        public string file;
    }

    [Serializable]
    public sealed class PositionData
    {
        public float x;
        public float z;
    }

    [Serializable]
    public sealed class SimulationStateData
    {
        public string status;
        public float time;
        public int agentCount;
    }

    [Serializable]
    public sealed class VisitorPositionData
    {
        public string id;
        public PositionData position;
        public float headingRad;
        public int state;
    }

    [Serializable]
    public sealed class SelectedRouteData
    {
        public string[] nodeIds;
        public string[] edgeIds;
    }

    [Serializable]
    public sealed class AlternativeRouteData
    {
        public string[] nodeIds;
        public string[] edgeIds;
    }

    [Serializable]
    public sealed class CrowdDensityData
    {
        public string edgeId;
        public float occupancy;
        public float congestion;
    }

    [Serializable]
    public sealed class QueuePositionData
    {
        public string nodeId;
        public int count;
    }

    [Serializable]
    public sealed class SelectionData
    {
        public string type;
        public string id;
    }
}
