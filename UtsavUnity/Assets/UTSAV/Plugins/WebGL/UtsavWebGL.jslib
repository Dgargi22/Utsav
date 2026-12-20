mergeInto(LibraryManager.library, {
  UtsavSendReady: function () {
    if (typeof window !== "undefined" && typeof window.utsavUnityReady === "function") {
      window.utsavUnityReady(JSON.stringify({
        protocol: "utsav.viewport/1",
        type: "unity.ready",
        payload: { ready: true }
      }));
    }
  },
  UtsavSendSelection: function (jsonPtr) {
    if (typeof window === "undefined" || typeof window.utsavUnitySelection !== "function") {
      return;
    }
    var json = UTF8ToString(jsonPtr);
    window.utsavUnitySelection(json);
  }
});
