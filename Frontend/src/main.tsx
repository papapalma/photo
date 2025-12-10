
  import { createRoot } from "react-dom/client";
  import App from "./App";
  import "./index.css";
  import { EventsProvider } from "./contexts/EventsContext";

  createRoot(document.getElementById("root")!).render(
    <EventsProvider>
      <App />
    </EventsProvider>
  );
  