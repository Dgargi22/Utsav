using UnityEngine;

namespace Utsav.Unity.Runtime
{
    public sealed class SelectableMarker : MonoBehaviour
    {
        public string SelectionType { get; private set; }
        public string Id { get; private set; }

        public void Configure(string selectionType, string id)
        {
            SelectionType = selectionType;
            Id = id;
        }
    }
}
