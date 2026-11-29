import { beforeEach, expect, it, vi } from "vite-plus/test";

const platform = vi.hoisted(() => ({ OS: "ios" as "ios" | "android" }));

vi.mock("react-native", () => ({
  Platform: {
    get OS() {
      return platform.OS;
    },
    Version: 26,
  },
}));
vi.mock("expo-glass-effect", () => ({ isGlassEffectAPIAvailable: () => false }));

async function routeOn(os: "ios" | "android") {
  platform.OS = os;
  const { CONNECTIONS_NEW_ROUTE } = await import("./connectionsNewRoute");
  return CONNECTIONS_NEW_ROUTE;
}

beforeEach(() => {
  vi.resetModules();
});

it("pushes Add a computer as a page on Android, where a sheet opened by a link stays collapsed", async () => {
  const route = await routeOn("android");
  expect(route.presentation).toBe("card");
  expect(route).not.toHaveProperty("sheetAllowedDetents");
});

it("keeps Add a computer a sheet on iPhone", async () => {
  const route = await routeOn("ios");
  expect(route.presentation).toBe("formSheet");
  expect(route.sheetAllowedDetents).toEqual([0.55, 0.7]);
});
