import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw-push.js")
      .then((registration) => {
        (
          window as unknown as {
            __ounjai_sw_registration?: ServiceWorkerRegistration;
          }
        ).__ounjai_sw_registration = registration;
      })
      .catch((error) => {
        console.warn("NOLANCane SW registration notice:", error);
      });
  });
}

// Suppress unhandled cross-origin script error noise from external scripts
if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => {
    if (
      event.message === "Script error." ||
      (event.filename && (event.filename.includes("scdn.co") || event.filename.includes("spotify")))
    ) {
      event.preventDefault();
      return true;
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
