import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { AiTextProvider } from "@evetry/ui/components/ai-text-suggestion";
import { requestAiText } from "@evetry/core/ai-text";
import "@fontsource-variable/inter";
import "./styles.css";
import { router } from "./router";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AiTextProvider.Provider value={requestAiText}>
      <RouterProvider router={router} />
    </AiTextProvider.Provider>
  </React.StrictMode>,
);
