import { parseTopicHref } from "@t3tools/shared/majordomeTopicLinks";

export interface Checks {
  /** Ids of topics the reply must name as a link at least once. */
  readonly linked?: ReadonlyArray<string>;
  /** Titles that are not everyday words here: every mention must be inside the topic's link. */
  readonly neverBare?: ReadonlyArray<string>;
  /** The question touches no topic, so the reply must link none. */
  readonly noLinks?: boolean;
}

const LINK = /\[[^\]\n]*\]\(([^)\s]+)\)/g;

export function grade(
  reply: string,
  checks: Checks,
): { readonly pass: boolean; readonly failures: ReadonlyArray<string> } {
  const failures: Array<string> = [];
  if (reply.trim() === "") failures.push("empty reply");
  const linked = new Set<string>();
  const rest = reply.replaceAll(LINK, (whole, href: string) => {
    const topicId = parseTopicHref(href);
    if (topicId === null) return whole;
    linked.add(topicId);
    return "";
  });
  for (const topicId of checks.linked ?? []) {
    if (!linked.has(topicId)) failures.push(`no link to ${topicId}`);
  }
  for (const title of checks.neverBare ?? []) {
    if (new RegExp(`\\b${title}\\b`).test(rest)) failures.push(`${title} named without its link`);
  }
  if (checks.noLinks && linked.size > 0) failures.push("links a topic nothing asked about");
  return { pass: failures.length === 0, failures };
}
