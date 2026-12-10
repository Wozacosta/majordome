import { connectionRoutes, routeHttpBaseUrl } from "@t3tools/client-runtime/connection";
import { useEffect, useState } from "react";

import type { EnvironmentPresentation } from "../../state/environments";
import { isHostedServer } from "./brains.logic";
import {
  readServerStanding,
  SERVER_STANDING_RECHECK_MS,
  type ServerStanding,
  serverStandingUrl,
} from "./serverEnded.logic";

/**
 * The Majordome server's standing while it does not answer: stopped because its subscription
 * ended, and until when its notes are kept. Null for any other server, while it answers, and
 * until the service has said.
 */
export function useServerEnded(environment: EnvironmentPresentation | null): ServerStanding | null {
  const phase = environment?.connection.phase;
  const route = environment === null ? undefined : connectionRoutes(environment.entry)[0];
  const address =
    environment !== null &&
    environment.entry.enabled &&
    phase !== "connected" &&
    isHostedServer(environment.label) &&
    route !== undefined
      ? routeHttpBaseUrl(route)
      : null;
  const [standing, setStanding] = useState<{
    readonly address: string;
    readonly answer: ServerStanding;
  } | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- a timer that asks the service again while the server is out of reach, cancelled when it answers or the chat changes
  useEffect(() => {
    if (address === null) return;
    const controller = new AbortController();
    const ask = () =>
      fetch(serverStandingUrl(address), { cache: "no-store", signal: controller.signal })
        .then((response) => (response.ok ? response.json() : null))
        .then((body) => setStanding({ address, answer: readServerStanding(body) }))
        // Out of reach is what the connection banner says already.
        .catch(() => undefined);
    void ask();
    const timer = setInterval(() => void ask(), SERVER_STANDING_RECHECK_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [address]);

  return address !== null && standing?.address === address && standing.answer.stopped
    ? standing.answer
    : null;
}
