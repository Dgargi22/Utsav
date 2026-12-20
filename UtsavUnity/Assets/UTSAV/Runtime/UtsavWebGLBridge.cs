using System.Runtime.InteropServices;

namespace Utsav.Unity.Runtime
{
    public static class UtsavWebGLBridge
    {
        [DllImport("__Internal")]
        private static extern void UtsavSendReady();

        [DllImport("__Internal")]
        private static extern void UtsavSendSelection(string json);

        public static void SendReady()
        {
            UtsavSendReady();
        }

        public static void SendSelection(string selectionType, string id)
        {
            var json = $"{{\"protocol\":\"utsav.viewport/1\",\"type\":\"selection.set\",\"payload\":{{\"type\":\"{Escape(selectionType)}\",\"id\":\"{Escape(id)}\"}}}}";
            UtsavSendSelection(json);
        }

        private static string Escape(string value)
        {
            return (value ?? string.Empty).Replace("\\", "\\\\").Replace("\"", "\\\"");
        }
    }
}
