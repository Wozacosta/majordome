import {
  type ProviderInstanceConfig,
  type ProviderInstanceId,
  resolveProviderInstanceEnabled,
  type ServerProvider,
} from "@t3tools/contracts";
import { MAJORDOME_AIS, type MajordomeAi, majordomeAiOf } from "@t3tools/shared/majordome";

/**
 * The first account of each AI Majordome offers that Settings does not list yet: one never saved,
 * which the computer keeps off until the owner sets it up.
 */
export function unlistedMajordomeAccounts(
  listed: ReadonlyArray<ProviderInstanceId>,
  providers: ReadonlyArray<ServerProvider>,
): ReadonlyArray<ServerProvider> {
  return MAJORDOME_AIS.flatMap((ai) => {
    const provider = providers.find(
      (candidate) => candidate.instanceId === ai.instanceId && majordomeAiOf(candidate) === ai,
    );
    return provider === undefined || listed.includes(provider.instanceId) ? [] : [provider];
  });
}

/** The AI an account in Settings runs, from the computer's report or else from what is saved. */
export function majordomeAiOfAccount(
  instance: ProviderInstanceConfig,
  provider: ServerProvider | undefined,
): MajordomeAi | undefined {
  if (provider !== undefined) return majordomeAiOf(provider);
  const config = instance.config;
  const agentId =
    typeof config === "object" && config !== null && "agentId" in config
      ? config.agentId
      : undefined;
  return majordomeAiOf({
    driver: instance.driver,
    registryAgentId: typeof agentId === "string" ? agentId : undefined,
  });
}

/** The AIs with no account switched on, whose rows offer Set up in place of the switch. */
export function majordomeAisToSetUp(
  accounts: ReadonlyArray<{
    readonly instance: ProviderInstanceConfig;
    readonly provider: ServerProvider | undefined;
  }>,
): ReadonlySet<MajordomeAi> {
  const on = new Set(
    accounts
      .filter((account) => resolveProviderInstanceEnabled(account.instance))
      .map((account) => majordomeAiOfAccount(account.instance, account.provider)),
  );
  return new Set(MAJORDOME_AIS.filter((ai) => !on.has(ai)));
}
