import { createFileRoute } from "@tanstack/react-router";
import { EnvironmentId } from "@t3tools/contracts";

import { ConnectionsPage } from "../components/majordome/ConnectionsPage";

function SettingsConnectorsRoute() {
  const { app, environmentId } = Route.useSearch();
  return <ConnectionsPage askedApp={app ?? null} askedOn={environmentId ?? null} />;
}

export const Route = createFileRoute("/_chat/settings/connectors")({
  // An assistant's "Connect Granola" link names the app and the computer its conversation is on.
  validateSearch: (raw: Record<string, unknown>) => ({
    ...(typeof raw.environmentId === "string" && raw.environmentId.trim()
      ? { environmentId: EnvironmentId.make(raw.environmentId) }
      : {}),
    ...(typeof raw.app === "string" && /^[a-z0-9]+$/.test(raw.app) ? { app: raw.app } : {}),
  }),
  component: SettingsConnectorsRoute,
});
