using System;
using System.Collections.Generic;
using UnityEngine;

namespace Utsav.Unity.Runtime
{
    public sealed class FestivalVisualization : MonoBehaviour
    {
        [SerializeField] private bool createNodeMarkers = true;
        [SerializeField] private bool createWalkways = true;

        private readonly Dictionary<string, Transform> nodeTransforms = new Dictionary<string, Transform>();
        private readonly Dictionary<string, Renderer> edgeRenderers = new Dictionary<string, Renderer>();
        private readonly Dictionary<string, EdgeData> edgeData = new Dictionary<string, EdgeData>();
        private readonly Dictionary<string, Material> materials = new Dictionary<string, Material>();

        public FestivalLayoutData Layout { get; private set; }

        public void Build(FestivalLayoutData layout)
        {
            if (layout == null || layout.nodes == null || layout.edges == null)
            {
                throw new ArgumentException("Festival layout is incomplete.");
            }

            ClearGeneratedObjects();
            Layout = layout;
            nodeTransforms.Clear();
            edgeRenderers.Clear();
            edgeData.Clear();

            var root = new GameObject("Generated Layout");
            root.transform.SetParent(transform, false);

            for (int i = 0; i < layout.nodes.Length; i++)
            {
                CreateNode(root.transform, layout.nodes[i]);
            }

            if (createWalkways)
            {
                for (int i = 0; i < layout.edges.Length; i++)
                {
                    CreateEdge(root.transform, layout.edges[i]);
                }
            }

            CreateFestivalDecorations(layout);
        }

        public bool TryGetNode(string id, out Transform node)
        {
            return nodeTransforms.TryGetValue(id, out node);
        }

        public void SetEdgeState(string edgeId, float congestion, bool blocked)
        {
            if (!edgeRenderers.TryGetValue(edgeId, out var renderer)) return;
            var material = blocked ? GetMaterial("blocked")
                : congestion >= 0.75f ? GetMaterial("red")
                : congestion >= 0.5f ? GetMaterial("yellow")
                : GetMaterial("green");
            renderer.sharedMaterial = material;
        }

        public void SetBlockedPathways(IEnumerable<string> edgeIds)
        {
            foreach (var pair in edgeRenderers)
            {
                var blocked = false;
                foreach (var id in edgeIds)
                {
                    if (id == pair.Key)
                    {
                        blocked = true;
                        break;
                    }
                }
                SetEdgeState(pair.Key, 0f, blocked);
            }
        }

        private void CreateNode(Transform parent, NodeData node)
        {
            var position = CoordinateMapper.ToUnity(node.position);
            var marker = new GameObject(node.id);
            marker.transform.SetParent(parent, false);
            marker.transform.position = position;
            nodeTransforms[node.id] = marker.transform;

            if (node.assetRef != null && !string.IsNullOrEmpty(node.assetRef.name))
            {
                var path = $"FBX/{CategoryFolder(node.assetRef.category)}/{node.assetRef.name}";
                var template = Resources.Load<GameObject>(path);
                if (template != null)
                {
                    var instance = Instantiate(template, marker.transform);
                    instance.name = node.assetRef.name;
                    instance.transform.localPosition = Vector3.zero;
                    instance.transform.localRotation = Quaternion.identity;
                }
                else
                {
                    Debug.LogWarning($"Missing UTSAV asset at Resources/{path}");
                }
            }

            if (createNodeMarkers)
            {
                var markerObject = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                markerObject.name = "NodeMarker";
                markerObject.transform.SetParent(marker.transform, false);
                markerObject.transform.localScale = new Vector3(0.45f, 0.03f, 0.45f);
                markerObject.transform.localPosition = Vector3.zero;
                markerObject.GetComponent<Renderer>().sharedMaterial = GetMaterial(NodeMaterial(node.type));
                markerObject.AddComponent<SelectableMarker>().Configure("node", node.id);
            }

            if (node.type == "exit")
            {
                CreateBeacon(marker.transform, "EmergencyExit", GetMaterial("red"));
            }
            else if (node.type == "attraction")
            {
                CreateBeacon(marker.transform, "Destination", GetMaterial("gold"));
            }
        }

        private void CreateEdge(Transform parent, EdgeData edge)
        {
            if (!nodeTransforms.TryGetValue(edge.from, out var from) ||
                !nodeTransforms.TryGetValue(edge.to, out var to))
            {
                return;
            }

            var delta = to.position - from.position;
            var length = delta.magnitude;
            var walkway = GameObject.CreatePrimitive(PrimitiveType.Cube);
            walkway.name = edge.id;
            walkway.transform.SetParent(parent, false);
            walkway.transform.position = (from.position + to.position) * 0.5f;
            walkway.transform.localScale = new Vector3(edge.width, 0.08f, length);
            walkway.transform.rotation = Quaternion.LookRotation(delta.normalized, Vector3.up);
            var renderer = walkway.GetComponent<Renderer>();
            renderer.sharedMaterial = edge.accessible ? GetMaterial("walkway") : GetMaterial("steps");
            edgeRenderers[edge.id] = renderer;
            edgeData[edge.id] = edge;
            DestroyCollider(walkway);
        }

        private void CreateBeacon(Transform parent, string name, Material material)
        {
            var beacon = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            beacon.name = name;
            beacon.transform.SetParent(parent, false);
            beacon.transform.localPosition = new Vector3(0f, 1.2f, 0f);
            beacon.transform.localScale = Vector3.one * 0.35f;
            beacon.GetComponent<Renderer>().sharedMaterial = material;
            DestroyCollider(beacon);
        }

        private void CreateFestivalDecorations(FestivalLayoutData layout)
        {
            var decorationRoot = new GameObject("Generated Decorations");
            decorationRoot.transform.SetParent(transform, false);
            if (layout.venue?.festivalType == "christmas")
            {
                PlaceDecoration(decorationRoot.transform, "common", "StreetLamp", "chr.gate_plaza", new Vector3(4f, 0f, 5f));
                PlaceDecoration(decorationRoot.transform, "common", "RestBench", "chr.rest_area", new Vector3(4f, 0f, 2f));
                PlaceDecoration(decorationRoot.transform, "christmas", "GiftBoxes", "chr.stalls_north", new Vector3(4f, 0f, -2f));
                PlaceDecoration(decorationRoot.transform, "common", "ShoppingStall", "chr.stalls_inner", new Vector3(3f, 0f, 2f));
                CreateProceduralToilet(decorationRoot.transform, "chr.rest_area", new Vector3(7f, 0f, -2f));
            }
            else if (layout.venue?.festivalType == "new_year")
            {
                PlaceDecoration(decorationRoot.transform, "newyear", "DecorativeLightPole", "nye.plaza", new Vector3(6f, 0f, 6f));
                PlaceDecoration(decorationRoot.transform, "newyear", "BalloonDecoration", "nye.clock_junction", new Vector3(4f, 0f, -4f));
                PlaceDecoration(decorationRoot.transform, "newyear", "DecorativeLightPole", "nye.stage", new Vector3(7f, 0f, 5f));
            }
        }

        private void PlaceDecoration(Transform parent, string category, string assetName, string nodeId, Vector3 offset)
        {
            if (!nodeTransforms.TryGetValue(nodeId, out var node)) return;
            var path = $"FBX/{CategoryFolder(category)}/{assetName}";
            var template = Resources.Load<GameObject>(path);
            if (template == null)
            {
                Debug.LogWarning($"Missing UTSAV decoration at Resources/{path}");
                return;
            }
            var instance = Instantiate(template, parent);
            instance.name = assetName;
            instance.transform.position = node.position + offset;
            instance.transform.rotation = Quaternion.identity;
        }

        private void CreateProceduralToilet(Transform parent, string nodeId, Vector3 offset)
        {
            if (!nodeTransforms.TryGetValue(nodeId, out var node)) return;
            var toilet = new GameObject("Procedural Toilet");
            toilet.transform.SetParent(parent, false);
            toilet.transform.position = node.position + offset;

            var body = GameObject.CreatePrimitive(PrimitiveType.Cube);
            body.name = "Toilet Booth";
            body.transform.SetParent(toilet.transform, false);
            body.transform.localPosition = Vector3.up * 1.1f;
            body.transform.localScale = new Vector3(2.2f, 2.2f, 1.8f);
            body.GetComponent<Renderer>().sharedMaterial = GetMaterial("walkway");
            DestroyCollider(body);

            var door = GameObject.CreatePrimitive(PrimitiveType.Cube);
            door.name = "Toilet Door";
            door.transform.SetParent(toilet.transform, false);
            door.transform.localPosition = new Vector3(0f, 1.05f, -0.91f);
            door.transform.localScale = new Vector3(0.8f, 1.7f, 0.05f);
            door.GetComponent<Renderer>().sharedMaterial = GetMaterial("junction");
            DestroyCollider(door);
        }

        private Material GetMaterial(string key)
        {
            if (materials.TryGetValue(key, out var existing)) return existing;
            var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard") ?? Shader.Find("Diffuse");
            var material = new Material(shader);
            material.name = $"UTSAV_{key}";
            material.color = key switch
            {
                "green" => new Color(0.12f, 0.75f, 0.34f),
                "yellow" => new Color(1f, 0.72f, 0.12f),
                "red" => new Color(0.86f, 0.12f, 0.18f),
                "blocked" => new Color(0.18f, 0.02f, 0.02f),
                "gold" => new Color(1f, 0.72f, 0.16f),
                "walkway" => new Color(0.42f, 0.46f, 0.55f),
                "steps" => new Color(0.55f, 0.39f, 0.18f),
                "entrance" => new Color(0.12f, 0.62f, 0.32f),
                "exit" => new Color(0.86f, 0.12f, 0.18f),
                "attraction" => new Color(0.95f, 0.68f, 0.12f),
                _ => new Color(0.3f, 0.36f, 0.48f)
            };
            materials[key] = material;
            return material;
        }

        private static string NodeMaterial(string type)
        {
            return type switch
            {
                "entrance" => "entrance",
                "exit" => "exit",
                "attraction" => "attraction",
                _ => "junction"
            };
        }

        private static string CategoryFolder(string value)
        {
            return value switch
            {
                "common" => "Common",
                "christmas" => "Christmas",
                "newyear" => "NewYear",
                _ => value
            };
        }

        private static void DestroyCollider(GameObject instance)
        {
            var collider = instance.GetComponent<Collider>();
            if (collider != null)
            {
                if (Application.isPlaying) Destroy(collider);
                else DestroyImmediate(collider);
            }
        }

        private void ClearGeneratedObjects()
        {
            var existing = transform.Find("Generated Layout");
            if (existing != null) DestroyImmediate(existing.gameObject);
            var decorations = transform.Find("Generated Decorations");
            if (decorations != null) DestroyImmediate(decorations.gameObject);
        }
    }
}
