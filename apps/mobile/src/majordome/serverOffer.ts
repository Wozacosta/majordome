import { Atom } from "effect/reactivity";

import type { EndedServer } from "./serverEnded.logic";
import type { ServerOffer } from "./serverPurchase.logic";

/**
 * What the App Store sells the server for; null where it sells none, which hides every way to
 * buy. Kept apart from the purchase code so a screen that only reads it loads no store module.
 */
export const serverOfferAtom = Atom.make<ServerOffer | null>(null).pipe(
  Atom.keepAlive,
  Atom.withLabel("majordome:server-offer"),
);

/**
 * Whether the signed-in account has a Majordome server it can connect to, which is offered
 * instead of a sale. Not one stopped because its subscription ended: that one is sold again.
 */
export const accountHasServerAtom = Atom.make(false).pipe(
  Atom.keepAlive,
  Atom.withLabel("majordome:account-has-server"),
);

/** The signed-in account's server while its subscription has ended; null when unknown. */
export const endedServerAtom = Atom.make<EndedServer | null>(null).pipe(
  Atom.keepAlive,
  Atom.withLabel("majordome:ended-server"),
);
