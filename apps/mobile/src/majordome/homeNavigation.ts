import { resetRootStack, type RootStackNavigation } from "../lib/root-stack-reset";

type RouteLike = { readonly name: string; readonly key?: string; readonly params?: object };

/**
 * The root stack showing one of home's pages over the chat list. It takes the place of whatever
 * was open above the list, as a chat picked from the list does, so Back returns to the list. Home
 * and the page already there keep their keys, so opening it twice doesn't rebuild either.
 */
function pageOverHome<State extends { readonly routes: readonly RouteLike[] }>(
  state: State,
  name: string,
) {
  const home = state.routes.find((route) => route.name === "Home") ?? { name: "Home" };
  const page = state.routes.find((route) => route.name === name) ?? { name };
  return { ...state, index: 1, routes: [home, page] };
}

/** The root stack showing the Today page over the chat list. */
export function todayNavigationState<State extends { readonly routes: readonly RouteLike[] }>(
  state: State,
) {
  return pageOverHome(state, "Today");
}

/** The root stack showing the Reading list over the chat list. */
export function readingListNavigationState<State extends { readonly routes: readonly RouteLike[] }>(
  state: State,
) {
  return pageOverHome(state, "ReadingList");
}

/** Opens the Today page from the chat list; `navigation` is what `openSettings` takes. */
export function openToday(navigation: RootStackNavigation): void {
  resetRootStack(navigation, todayNavigationState);
}

/** Opens the Reading list from the chat list. */
export function openReadingList(navigation: RootStackNavigation): void {
  resetRootStack(navigation, readingListNavigationState);
}
