using UnityEditor;
using UnityEngine;
using Utsav.Unity.Tests;

namespace Utsav.Unity.Editor
{
    public static class UnityTestHarness
    {
        public static void RunTests()
        {
            try
            {
                var tests = new SnapshotProtocolTests();
                tests.ChristmasSnapshotUsesExistingProtocolFields();
                tests.CoordinateMapperUsesOneMeterToOneUnityUnit();
                Debug.Log("UTSAV Unity EditMode tests passed: 2");
                EditorApplication.Exit(0);
            }
            catch (System.Exception exception)
            {
                Debug.LogError($"UTSAV Unity EditMode tests failed: {exception}");
                EditorApplication.Exit(1);
            }
        }
    }
}
