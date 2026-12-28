import type { getPaseoClient } from "@getpaseo/plugin/client";

/**
 * Paseo's own types, from the two places that Paseo supplies itself: the plugin SDK and the protocol.
 * An installed plugin has no `node_modules`, and Paseo refuses it when a type of `@getpaseo/client` is asked for.
 */

export type { AgentSnapshotPayload as PaseoAgent, WorkspaceArchiveWarning as PaseoArchiveWarning, WorkspaceDescriptorPayload as PaseoWorkspace } from "@getpaseo/protocol/messages";
export type PaseoApi = ReturnType<typeof getPaseoClient>;
export type PaseoTimeline = ReturnType<PaseoApi["agents"]["ref"]>["timeline"];
