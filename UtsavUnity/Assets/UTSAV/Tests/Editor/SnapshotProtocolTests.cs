using NUnit.Framework;
using UnityEditor;
using UnityEngine;
using Utsav.Unity.Runtime;

namespace Utsav.Unity.Tests
{
    public sealed class SnapshotProtocolTests
    {
        [Test]
        public void ChristmasSnapshotUsesExistingProtocolFields()
        {
            var text = AssetDatabase.LoadAssetAtPath<TextAsset>(
                "Assets/UTSAV/Samples/christmas_snapshot.json");
            Assert.IsNotNull(text);

            var envelope = JsonUtility.FromJson<ViewportEnvelope>(text.text);
            Assert.AreEqual("utsav.viewport/1", envelope.protocol);
            Assert.AreEqual("sim.snapshot", envelope.type);
            Assert.AreEqual("christmas-market", envelope.payload.festivalLayout.venue.id);
            Assert.AreEqual("chr.tree", envelope.payload.selectedRoute.nodeIds[3]);
            Assert.AreEqual("chr.entrance__chr.gate_plaza",
                envelope.payload.selectedRoute.edgeIds[0]);
        }

        [Test]
        public void CoordinateMapperUsesOneMeterToOneUnityUnit()
        {
            var venue = new Vector2(-56f, 12f);
            var unity = CoordinateMapper.ToUnity(venue.x, venue.y);
            Assert.AreEqual(venue.x, unity.x);
            Assert.AreEqual(venue.y, unity.z);
            Assert.AreEqual(0f, unity.y);
        }
    }
}
