using UnityEngine;

namespace Utsav.Unity.Runtime
{
    public static class CoordinateMapper
    {
        public const float Scale = 1f;

        public static Vector3 ToUnity(PositionData position, float y = 0f)
        {
            return new Vector3(position.x * Scale, y, position.z * Scale);
        }

        public static Vector3 ToUnity(float x, float z, float y = 0f)
        {
            return new Vector3(x * Scale, y, z * Scale);
        }

        public static Vector2 ToVenue(Vector3 position)
        {
            return new Vector2(position.x / Scale, position.z / Scale);
        }
    }
}
