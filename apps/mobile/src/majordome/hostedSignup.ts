import { getClerkInstance } from "@clerk/expo";
import { runAtomCommand } from "@t3tools/client-runtime/state/runtime";
import {
  AuthAccessWriteScope,
  AuthStandardClientScopes,
  EnvironmentId,
  MAJORDOME_ACCOUNT_SIGN_IN_PATH,
} from "@t3tools/contracts";
import {
  ACCOUNT_TOKEN_OPTIONS,
  readAccountServers,
  signInToAccountServer,
} from "@t3tools/shared/majordomeAccount";
import { AsyncResult, Atom } from "effect/reactivity";
import * as Updates from "expo-updates";
import { AppState, Platform } from "react-native";

import { hasAccountPublicConfig, resolveCloudPublicConfig } from "../features/cloud/publicConfig";
import { buildPairingUrl, parsePairingUrl } from "../features/connection/pairing";
import { writeFileAtomically } from "../lib/atomic-file";
import { majordomeStore } from "../native/majordomeStore";
import { tryOpenExternalUrl } from "../lib/openExternalUrl";
import { environmentCatalog } from "../connection/catalog";
import { appAtomRegistry } from "../state/atom-registry";
import { authEnvironment } from "../state/auth";
import { readEnvironmentScope } from "../state/session";
import {
  pairEnvironment,
  savedConnectionsByIdAtom,
} from "../state/use-remote-environment-registry";
import { workspaceConnections } from "../state/workspace";
import {
  accountConnectErrorForOwner,
  connectErrorForOwner,
  MAJORDOME_SERVER,
  serverWording,
} from "./connectWording";
import { isMajordome } from "./env";
import {
  endedComputerIds,
  failedComputers,
  firstEndedServer,
  serverBack,
  silentServerAddresses,
} from "./serverEnded.logic";
import { accountHasServerAtom, endedServerAtom, serverOfferAtom } from "./serverOffer";
import {
  alreadyConnected,
  brokerUrl,
  makeHostedServer,
  readSignupProgress,
  setupPageUrl,
  SIGNUP_IDLE,
  signupNext,
  signupPairingUrl,
  signupProgress,
  storedPairingUrl,
  waitUntilReady,
  type HostedServer,
  type SignupEvent,
  type SignupNote,
  type SignupState,
} from "./hostedSignup.logic";
import {
  awaitingApprovalNote,
  buyDecision,
  checkoutFailedNote,
  confirmStorePurchase,
  isFirstPurchase,
  nothingToRestoreNote,
  notPaidNote,
  paidTransaction,
  payingOffered,
  paymentArrived,
  purchaseFailure,
  type BillingStatusResult,
  readBillingStatus,
  serverCheckout,
  serverOffer,
  serverProductId,
  signedOutNote,
  storeFailedNote,
  type Store,
  type StorePurchase,
  webPayingOffered,
  webServerOffer,
} from "./serverPurchase.logic";

// Spelled out in full: Expo only inlines `process.env.EXPO_PUBLIC_*` written this way.
export const BROKER_URL = brokerUrl(process.env.EXPO_PUBLIC_MAJORDOME_BROKER_URL);
/**
 * The Google Play build, told apart by the update channel written into it, which no update can
 * change. Play lets it sell a server only through Play Billing and forbids pointing to another
 * way to pay.
 */
const PLAY_BUILD = Platform.OS === "android" && Updates.channel === "play";
/** Who takes the payment for a server bought in the app: Apple, or Google Play in its build. */
const STORE: Store = PLAY_BUILD ? "google" : "apple";
const PRODUCT_ID = serverProductId(STORE, process.env.EXPO_PUBLIC_MAJORDOME_SERVER_PRODUCT_ID);
/** What the purchase screens say, in the words of the store that takes the payment. */
export const SERVER_WORDS = serverWording(STORE);
/** Servers are sold in the app through Apple and Google Play only, to a Majordome account. */
const SOLD_HERE =
  isMajordome &&
  (Platform.OS === "ios" || PLAY_BUILD) &&
  majordomeStore !== null &&
  hasAccountPublicConfig();
/**
 * The Android app installed from GitHub pays for the server on Majordome's own page, opened from
 * the app: Google's billing only runs in an app installed from its store.
 */
export const SOLD_ON_WEB =
  isMajordome && Platform.OS === "android" && !PLAY_BUILD && hasAccountPublicConfig();
const FILE_NAME = "majordome-hosted-signup.json";
// The link makes its holder the server's owner, so it stays out of the file, which backups copy.
const PAIRING_URL_KEY = "majordome.hosted-signup.pairing-url";

async function keepPairingUrl(pairingUrl: string | null): Promise<void> {
  const SecureStore = await import("expo-secure-store");
  const deviceOnly = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
  if (pairingUrl === null) await SecureStore.deleteItemAsync(PAIRING_URL_KEY, deviceOnly);
  else await SecureStore.setItemAsync(PAIRING_URL_KEY, pairingUrl, deviceOnly);
}

async function keptPairingUrl(): Promise<string | null> {
  try {
    const SecureStore = await import("expo-secure-store");
    return await SecureStore.getItemAsync(PAIRING_URL_KEY, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch {
    return null;
  }
}

/** Outside React, so a signup under way carries on when its screen is closed. */
export const hostedSignupAtom = Atom.make<SignupState>(SIGNUP_IDLE).pipe(
  Atom.keepAlive,
  Atom.withLabel("majordome:hosted-signup"),
);

async function progressFile() {
  const { File, Paths } = await import("expo-file-system");
  return new File(Paths.document, FILE_NAME);
}

let writing: Promise<void> = Promise.resolve();

function dispatch(event: SignupEvent): SignupState {
  const before = appAtomRegistry.get(hostedSignupAtom);
  const next = signupNext(before, event);
  if (next === before) return next;
  appAtomRegistry.set(hostedSignupAtom, next);
  const pairingUrl = signupPairingUrl(next);
  if (pairingUrl !== signupPairingUrl(before)) {
    writing = writing.then(() => keepPairingUrl(pairingUrl)).catch(() => undefined);
  }
  const kept = JSON.stringify(signupProgress(next));
  if (kept !== JSON.stringify(signupProgress(before))) {
    writing = writing
      .then(async () => writeFileAtomically(await progressFile(), kept))
      .catch(() => undefined);
  }
  return next;
}

let loading: Promise<void> | null = null;

/** Picks up a server made earlier whose setup was not finished. */
export function loadHostedSignup(): Promise<void> {
  loading ??= (async () => {
    let stored: unknown = null;
    try {
      const file = await progressFile();
      if (file.exists) stored = JSON.parse(await file.text());
    } catch {
      // An unreadable copy is the same as none.
    }
    // A file from an earlier version holds the link: resuming writes both again, each in its place.
    const pairingUrl = storedPairingUrl(stored) ?? (await keptPairingUrl());
    const next = dispatch({ type: "resumed", progress: readSignupProgress(stored), pairingUrl });
    if (pairingUrl !== null && signupPairingUrl(next) === null) {
      writing = writing.then(() => keepPairingUrl(null)).catch(() => undefined);
    }
  })();
  return loading;
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

// The same account the screens sign in to, reached here so a purchase carries on without one open.
const { publishableKey } = resolveCloudPublicConfig().clerk;
// No token cache named: naming one replaces the provider's, which is what keeps this account
// and the native sign-in form on one session.
const account = () => (publishableKey === null ? null : getClerkInstance({ publishableKey }));

async function accountToken(): Promise<string | null> {
  try {
    return (await account()?.session?.getToken(ACCOUNT_TOKEN_OPTIONS)) ?? null;
  } catch {
    return null;
  }
}

const SERVER_NAME = "Your server";

/** A one-time code for a server the account owns, as a link, or why there is none. */
async function accountPairingUrl(
  server: HostedServer,
): Promise<{ readonly url: string } | { readonly problem: string }> {
  const token = await accountToken();
  if (token === null) return { problem: MAJORDOME_SERVER.signInToConnect };
  const listed = readAccountServers(account()?.user?.unsafeMetadata).find((entry) =>
    alreadyConnected(server.url, [entry.url]),
  );
  const signedIn = await signInToAccountServer({
    // The server's own sign-in key, when the account lists it; a server not listed asks for none.
    server: { environmentId: "", url: server.url, ...listed, name: SERVER_NAME },
    token,
    path: MAJORDOME_ACCOUNT_SIGN_IN_PATH,
    request: (url, init) => fetch(url, init),
  });
  return signedIn.ok
    ? { url: buildPairingUrl(server.url, signedIn.credential) }
    : { problem: signedIn.message };
}

async function pair(server: HostedServer): Promise<void> {
  const fresh = server.pairingUrl !== null;
  let pairingUrl: string;
  if (server.pairingUrl !== null) {
    // The same spelling a scanned code is connected with.
    const { host, code } = parsePairingUrl(server.pairingUrl);
    pairingUrl = buildPairingUrl(host, code);
  } else {
    const made = await accountPairingUrl(server);
    if ("problem" in made) {
      dispatch({ type: "pairingFailed", message: made.problem });
      return;
    }
    pairingUrl = made.url;
  }
  const outcome = await pairEnvironment(pairingUrl);
  if (outcome.ok && outcome.environmentId !== undefined) {
    dispatch({ type: "paired", environmentId: outcome.environmentId, fresh });
    return;
  }
  const message =
    outcome.error === null
      ? "This phone couldn't connect to your server."
      : fresh
        ? connectErrorForOwner(outcome.error)
        : accountConnectErrorForOwner(outcome.error, SERVER_NAME);
  dispatch({ type: "pairingFailed", message });
}

const state = () => appAtomRegistry.get(hostedSignupAtom);
const stop = (note: SignupNote | null) => void dispatch({ type: "stopped", note });

/**
 * The paid account's server, made if it is not yet, then this phone connected to it.
 */
async function makeAndConnect(token: string, asked = true): Promise<void> {
  const { step } = state();
  if (step !== "idle" && step !== "paying") return;
  dispatch({ type: "submit" });
  const made = await makeHostedServer(fetch, BROKER_URL, token);
  if (!made.ok) return stop({ kind: "error", message: made.message });
  // Paying again starts the server that had ended: what the screens say about it is read anew.
  void readAccountStatus();
  const connections = Object.values(appAtomRegistry.get(savedConnectionsByIdAtom));
  if (
    made.server.pairingUrl === null &&
    alreadyConnected(
      made.server.url,
      connections.map((connection) => connection.httpBaseUrl),
    )
  ) {
    // Nothing is left to do: the page leaves for the list, where the server shows. A purchase
    // settled with nobody on the page leaves no end for a later visit to act on.
    return asked ? void dispatch({ type: "connected" }) : stop(null);
  }
  dispatch({ type: "made", server: made.server });
  await waitUntilReady(fetch, BROKER_URL, made.server.name, wait);
  dispatch({ type: "ready" });
  await pair(made.server);
}

const settling = new Map<string, Promise<void>>();

/**
 * Takes one purchase of the server to its end. The App Store hands a purchase over again at
 * every launch until it is marked delivered, which happens only once the service confirms it.
 */
function settle(purchase: StorePurchase): Promise<void> {
  const transactionId = paidTransaction(purchase, PRODUCT_ID);
  if (transactionId === null) return Promise.resolve();
  const running = settling.get(transactionId);
  if (running !== undefined) return running;
  const run = (async () => {
    const token = await accountToken();
    // Nobody to give it to: it comes back at the next launch, or once someone signs in.
    if (token === null) return state().step === "paying" ? stop(signedOutNote) : undefined;
    const asked = state().step === "paying";
    if (asked) dispatch({ type: "pay", doing: "confirming" });
    const refusal = await confirmStorePurchase(fetch, BROKER_URL, token, transactionId, STORE);
    if (refusal !== null) return asked ? stop(refusal) : undefined;
    await majordomeStore?.finish(transactionId).catch(() => undefined);
    if (asked || isFirstPurchase(purchase)) await makeAndConnect(token, asked);
  })().finally(() => settling.delete(transactionId));
  settling.set(transactionId, run);
  return run;
}

async function settleUnfinished(): Promise<void> {
  const unfinished = (await majordomeStore?.unfinished().catch(() => [])) ?? [];
  for (const purchase of unfinished) await settle(purchase);
}

/**
 * Listens for purchases from the first moment: one bought earlier and not yet delivered arrives
 * at launch. Does nothing where servers are not sold.
 */
export function installServerPurchases(): () => void {
  if (SOLD_ON_WEB) return installWebOffer();
  const store = majordomeStore;
  if (!SOLD_HERE || store === null) return () => undefined;
  const stopWatching = watchAccount(() => Promise.all([settleUnfinished(), readAccountStatus()]));
  const listening = store.addListener("purchase", (purchase) => void settle(purchase));
  void settleUnfinished();
  void (async () => {
    try {
      const [offered, product] = await Promise.all([
        payingOffered(fetch, BROKER_URL, STORE),
        store.product(PRODUCT_ID),
      ]);
      if (!offered || product === null) return;
      appAtomRegistry.set(serverOfferAtom, serverOffer(product, product.trialOpen));
    } catch {
      // No store to buy from: the app says what it said before servers were sold.
    }
  })();
  return () => {
    stopWatching();
    listening.remove();
  };
}

function forgetAccountStatus(): void {
  appAtomRegistry.set(accountHasServerAtom, false);
  appAtomRegistry.set(endedServerAtom, null);
}

/**
 * Reads what the signed-in account has, so a screen offers its server before selling one and
 * says of a server whose subscription ended that it did. An answer that did not come leaves
 * what was known as it was.
 */
async function readAccountStatus(): Promise<BillingStatusResult | null> {
  const token = await accountToken();
  const read = token === null ? null : await readBillingStatus(fetch, BROKER_URL, token);
  if (read?.kind !== "status") return read;
  const { live, hasServer, endedServer } = read.status;
  const back = serverBack(appAtomRegistry.get(endedServerAtom), read.status);
  appAtomRegistry.set(accountHasServerAtom, live || (hasServer && endedServer === null));
  appAtomRegistry.set(endedServerAtom, endedServer);
  if (back !== null) void reconnectTo(back);
  return read;
}

/**
 * Why a Majordome server of this phone does not answer: the account says when it can, and the
 * service answers by the server's address alone when the account cannot, signed out or bought
 * on another account.
 */
async function readEndedServer(): Promise<void> {
  const read = await readAccountStatus();
  if (read?.kind === "status" && read.status.endedServer !== null) return;
  const addresses = silentServerAddresses(
    appAtomRegistry.get(workspaceConnections.environmentsAtom),
    Object.values(appAtomRegistry.get(savedConnectionsByIdAtom)),
  );
  const ended = await firstEndedServer(fetch, BROKER_URL, addresses);
  if (ended !== undefined) appAtomRegistry.set(endedServerAtom, ended);
}

/** Connects again to a server that was started again, once it answers: its address is the same. */
async function reconnectTo(server: { readonly name: string; readonly url: string }): Promise<void> {
  await waitUntilReady(fetch, BROKER_URL, server.name, wait);
  const connections = Object.values(appAtomRegistry.get(savedConnectionsByIdAtom));
  for (const environmentId of endedComputerIds(server, connections)) {
    void runAtomCommand(appAtomRegistry, environmentCatalog.retryNow, environmentId, {
      reportFailure: false,
    });
  }
}

/**
 * Asks about the account again when it matters between launches: a computer of this phone
 * stops answering, which is how a subscription that ended shows, and the app comes back to the
 * front, which is how someone returns from paying.
 */
function watchAccountStatus(): () => void {
  let failed: ReadonlySet<string> = new Set();
  const stopWatchingComputers = appAtomRegistry.subscribe(
    workspaceConnections.environmentsAtom,
    (computers) => {
      const next = failedComputers(failed, computers);
      failed = next.failed;
      if (next.isNew) void readEndedServer();
    },
    { immediate: true },
  );
  const watchingApp = AppState.addEventListener("change", (state) => {
    if (state === "active") void readEndedServer();
  });
  return () => {
    stopWatchingComputers();
    watchingApp.remove();
  };
}

/** Keeps what the signed-in account has up to date, running `signedIn` at each sign-in. */
function watchAccount(signedIn: () => Promise<unknown>): () => void {
  let signedInAs: string | null = null;
  const stopWatchingAccount = account()?.addListener(({ session }) => {
    const id = session?.id ?? null;
    if (id === signedInAs) return;
    signedInAs = id;
    if (id === null) forgetAccountStatus();
    else void signedIn();
  });
  const stopWatchingStatus = watchAccountStatus();
  return () => {
    stopWatchingAccount?.();
    stopWatchingStatus();
  };
}

/** Shows the website's offer, with its price once someone is signed in. */
function installWebOffer(): () => void {
  const showPrice = async () => {
    const read = await readAccountStatus();
    if (read?.kind === "status" && read.status.web !== null) {
      appAtomRegistry.set(serverOfferAtom, webServerOffer(read.status.web));
    }
  };
  const stopWatching = watchAccount(showPrice);
  void (async () => {
    if (!(await webPayingOffered(fetch, BROKER_URL))) return;
    if (appAtomRegistry.get(serverOfferAtom) === null) {
      appAtomRegistry.set(serverOfferAtom, webServerOffer(null));
    }
    await showPrice();
  })();
  return stopWatching;
}

/** Resolves when the person is back in the app after leaving it for the payment page. */
function backFromBrowser(): Promise<void> {
  return new Promise((done) => {
    let left = AppState.currentState !== "active";
    const finish = () => {
      clearTimeout(neverLeft);
      watching.remove();
      done();
    };
    const watching = AppState.addEventListener("change", (next) => {
      if (next !== "active") left = true;
      else if (left) finish();
    });
    // A browser that never took the screen leaves nothing to wait for.
    const neverLeft = setTimeout(() => (left ? undefined : finish()), 8000);
  });
}

/** Pays on the website in the phone's browser, then makes the server once the payment is in. */
async function buyOnWeb(token: string): Promise<void> {
  const checkout = await serverCheckout(fetch, BROKER_URL, token);
  if ("note" in checkout) return stop(checkout.note);
  dispatch({ type: "pay", doing: "buying" });
  const returned = backFromBrowser();
  if (!(await tryOpenExternalUrl(checkout.url))) return stop(checkoutFailedNote);
  await returned;
  dispatch({ type: "pay", doing: "confirming" });
  // The sign-in may have been renewed while the payment page was open.
  const fresh = (await accountToken()) ?? token;
  const paid = await paymentArrived(() => readBillingStatus(fetch, BROKER_URL, fresh), wait);
  if (!paid) return stop(notPaidNote);
  await makeAndConnect(fresh);
}

/**
 * Sells the signed-in account a server, unless it has one or none can be made: through Apple's
 * sheet on the iPhone and Google Play's in its build, on Majordome's own page in the Android app
 * from GitHub.
 */
export async function buyServer(): Promise<void> {
  // Only the first of two presses gets past here: the state changes before anything is awaited.
  if (state().step !== "idle") return;
  dispatch({ type: "pay", doing: "checking" });
  const token = await accountToken();
  if (token === null) return stop(signedOutNote);
  const decision = buyDecision(await readBillingStatus(fetch, BROKER_URL, token));
  if (!decision.buy) return stop(decision.note);
  if (SOLD_ON_WEB) return buyOnWeb(token);
  // A store account pays for one server at most. The store's sheet would only say "already
  // subscribed" and hand the same purchase back, so the service is asked whose it is instead.
  const owned = (await majordomeStore?.owned(false).catch(() => [])) ?? [];
  let bought = owned.find((candidate) => paidTransaction(candidate, PRODUCT_ID) !== null);
  if (bought === undefined) {
    dispatch({ type: "pay", doing: "buying" });
    try {
      const answer = await majordomeStore?.buy(PRODUCT_ID, decision.appToken);
      if (answer === undefined || answer.outcome === "cancelled") return stop(null);
      if (answer.outcome !== "purchased") return stop(awaitingApprovalNote);
      bought = answer.purchase;
    } catch (cause) {
      return stop(purchaseFailure(cause));
    }
  }
  // The listener may have the same purchase: whichever comes first carries it, the other waits.
  await settle(bought);
  if (state().step === "paying") stop(storeFailedNote);
}

/** Finds a server subscription this store account already pays for and connects to its server. */
export async function restoreServer(): Promise<void> {
  if (state().step !== "idle") return;
  dispatch({ type: "pay", doing: "restoring" });
  let owned: ReadonlyArray<StorePurchase>;
  try {
    owned = (await majordomeStore?.owned(true)) ?? [];
  } catch (cause) {
    return stop(purchaseFailure(cause));
  }
  const purchase = owned.find((candidate) => paidTransaction(candidate, PRODUCT_ID) !== null);
  if (purchase === undefined) return stop(nothingToRestoreNote(STORE));
  await settle(purchase);
}

/** Where the subscription is cancelled: the store's own page, or majord.me for one paid on the web. */
export function manageSubscription(): void {
  if (SOLD_ON_WEB) {
    void tryOpenExternalUrl("https://majord.me/server");
    return;
  }
  void majordomeStore?.manage().catch(() => undefined);
}

/** Connects this phone to the server the account already has. */
export async function connectToServer(): Promise<void> {
  if (state().step !== "idle") return;
  dispatch({ type: "pay", doing: "checking" });
  const token = await accountToken();
  if (token === null) return stop(signedOutNote);
  await makeAndConnect(token);
}

/** Tries connecting this phone again to a server already made. */
export async function retryPairing(): Promise<void> {
  const next = dispatch({ type: "retryPairing" });
  if (next.step === "pairing") await pair(next.server);
}

/** Ends the signup: the server is on this phone's list from here on. */
export function finishHostedSignup(): void {
  dispatch({ type: "finished" });
}

/** Starts over once the screen is left with nothing under way. */
export function resetHostedSignup(): void {
  const { step } = appAtomRegistry.get(hostedSignupAtom);
  if (step === "done" || step === "idle") appAtomRegistry.set(hostedSignupAtom, SIGNUP_IDLE);
}

/** Drops a signup wherever it stands, with what the phone kept of it. For starting over. */
export function forgetHostedSignup(): void {
  appAtomRegistry.set(hostedSignupAtom, SIGNUP_IDLE);
  writing = writing
    .then(async () => {
      await keepPairingUrl(null);
      const file = await progressFile();
      if (file.exists) file.delete();
    })
    .catch(() => undefined);
}

export type OpenSetupResult = "opened" | "notAllowed" | "failed";

export const SETUP_NOT_ALLOWED =
  "This phone isn't allowed to do that. Open Majordome on your computer to finish setting up.";
export const SETUP_FAILED =
  "The setup page couldn't be opened. Check that Majordome is connected, then try again.";

/**
 * Opens the computer's own welcome page in the browser, signed in with a one-time code, for the
 * setup the phone has no screen for: restoring a backup or using notes already there.
 */
export async function openSetupPage(environmentId: string): Promise<OpenSetupResult> {
  const id = EnvironmentId.make(environmentId);
  const address = appAtomRegistry.get(savedConnectionsByIdAtom)[id]?.httpBaseUrl;
  if (address === undefined) return "failed";
  if (!readEnvironmentScope(id, AuthAccessWriteScope)) return "notAllowed";
  const result = await runAtomCommand(
    appAtomRegistry,
    authEnvironment.createPairingCredential,
    {
      environmentId: id,
      input: {
        label: "Web browser",
        scopes: AuthStandardClientScopes.filter((scope) => readEnvironmentScope(id, scope)),
      },
    },
    { reportFailure: false },
  );
  if (!AsyncResult.isSuccess(result)) return "failed";
  const url = setupPageUrl(address, result.value.credential);
  return url !== null && (await tryOpenExternalUrl(url)) ? "opened" : "failed";
}
