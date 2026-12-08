self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.title || "وظائف الهندسة الطبية", {
    body: d.body || "", icon: "/icon.png", badge: "/icon.png", dir: "rtl", lang: "ar", data: { url: d.url || "/me" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data.url));
});
