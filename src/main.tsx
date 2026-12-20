import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App, { DashboardErrorBoundary, SetupNotice } from "./App";
import "./index.css";

const root = createRoot(document.getElementById("root")!);
const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim();

if (!convexUrl) {
  root.render(
    <StrictMode>
      <SetupNotice />
    </StrictMode>,
  );
} else {
  const convex = new ConvexReactClient(convexUrl);
  root.render(
    <StrictMode>
      <ConvexProvider client={convex}>
        <DashboardErrorBoundary>
          <App />
        </DashboardErrorBoundary>
      </ConvexProvider>
    </StrictMode>,
  );
}
