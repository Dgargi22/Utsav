using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using Utsav.Unity.Runtime;

namespace Utsav.Unity.Editor
{
    public static class FestivalSceneBuilder
    {
        private const string VenueRoot = "Assets/UTSAV/StreamingAssets/Venues";
        private const string SceneRoot = "Assets/UTSAV/Scenes";
        private const string WebGlOutput = "Builds/WebGL";

        [MenuItem("UTSAV/Build Festival Scenes")]
        public static void BuildBoth()
        {
            BuildChristmas();
            BuildNewYear();
        }

        [MenuItem("UTSAV/Build Christmas Festival")]
        public static void BuildChristmas()
        {
            BuildFestival("christmas-market", "ChristmasFestival");
        }

        [MenuItem("UTSAV/Build New Year Festival")]
        public static void BuildNewYear()
        {
            BuildFestival("new-year-celebration", "NewYearFestival");
        }

        [MenuItem("UTSAV/Build WebGL")]
        public static void BuildWebGL()
        {
            if (!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.WebGL, BuildTarget.WebGL))
            {
                Debug.LogError("WebGL Build Support is not installed for Unity 6000.7.1f1. Install WebGL Build Support from Unity Hub.");
                return;
            }

            BuildBoth();
            var scenePaths = new[]
            {
                $"{SceneRoot}/ChristmasFestival.unity",
                $"{SceneRoot}/NewYearFestival.unity"
            };
            EditorBuildSettings.scenes = new[]
            {
                new EditorBuildSettingsScene(scenePaths[0], true),
                new EditorBuildSettingsScene(scenePaths[1], true)
            };

            PlayerSettings.WebGL.memorySize = 256;
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.dataCaching = true;
            PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.None;
            PlayerSettings.WebGL.threadsSupport = false;

            var output = Path.Combine(Directory.GetCurrentDirectory(), WebGlOutput);
            Directory.CreateDirectory(output);
            var options = new BuildPlayerOptions
            {
                scenes = scenePaths,
                locationPathName = output,
                target = BuildTarget.WebGL,
                options = BuildOptions.None
            };
            var report = BuildPipeline.BuildPlayer(options);
            if (report.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded)
            {
                Debug.LogError($"UTSAV WebGL build failed: {report.summary.result}");
                return;
            }
            Debug.Log($"UTSAV WebGL build succeeded: {output}");
        }

        private static void BuildFestival(string venueId, string sceneName)
        {
            var venuePath = $"{VenueRoot}/{venueId}.venue.json";
            var textAsset = AssetDatabase.LoadAssetAtPath<TextAsset>(venuePath);
            if (textAsset == null)
            {
                Debug.LogError($"UTSAV venue JSON not found: {venuePath}");
                return;
            }

            var layout = JsonUtility.FromJson<FestivalLayoutData>(textAsset.text);
            if (layout?.nodes == null || layout.edges == null)
            {
                Debug.LogError($"UTSAV venue JSON is invalid: {venuePath}");
                return;
            }

            EnsureFolder(SceneRoot);
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var root = new GameObject("UTSAV_Generated");
            var festival = root.AddComponent<FestivalVisualization>();
            festival.Build(layout);

            var visitorPool = root.AddComponent<VisitorMarkerPool>();
            visitorPool.Initialize();
            var simulation = root.AddComponent<SimulationVisualization>();
            var bridgeObject = new GameObject("UtsavBridge");
            var receiver = bridgeObject.AddComponent<SnapshotReceiver>();
            receiver.Configure(festival, simulation);
            bridgeObject.AddComponent<UnitySelectionBridge>();

            var cameraObject = new GameObject("UTSAV Isometric Camera");
            var camera = cameraObject.AddComponent<Camera>();
            camera.tag = "MainCamera";
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = layout.venue.festivalType == "christmas"
                ? new Color(0.04f, 0.09f, 0.08f)
                : new Color(0.025f, 0.03f, 0.12f);
            camera.fieldOfView = 45f;
            cameraObject.AddComponent<IsometricCameraController>().Configure(layout.world.bounds);

            var lightObject = new GameObject("UTSAV Festival Light");
            var light = lightObject.AddComponent<Light>();
            light.type = LightType.Directional;
            light.color = layout.venue.festivalType == "christmas"
                ? new Color(1f, 0.82f, 0.62f)
                : new Color(0.62f, 0.72f, 1f);
            light.intensity = 0.85f;
            light.shadows = LightShadows.None;
            light.transform.rotation = Quaternion.Euler(48f, 35f, 0f);

            var scenePath = $"{SceneRoot}/{sceneName}.unity";
            EditorSceneManager.SaveScene(scene, scenePath);
            EditorSceneManager.MarkSceneDirty(scene);
            AssetDatabase.SaveAssets();
            Debug.Log($"UTSAV scene generated: {scenePath}");
        }

        private static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            var parent = Path.GetDirectoryName(path)?.Replace("\\", "/");
            var leaf = Path.GetFileName(path);
            if (!string.IsNullOrEmpty(parent)) EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, leaf);
        }
    }
}
