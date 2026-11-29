import { sheetRoute } from "../layout/route-options";

// A pairing link opens this screen while the app starts or comes back from the browser. An
// Android formSheet presented then rests collapsed below the screen, so Android pushes it.
export const CONNECTIONS_NEW_ROUTE = sheetRoute({ detent: 0.55, maxDetent: 0.7, android: "card" });
