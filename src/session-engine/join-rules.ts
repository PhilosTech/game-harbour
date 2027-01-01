export type JoinDecision = "create" | "return" | "name_taken" | "not_in_session";

type JoinRequest = {
  phase: "LOBBY" | "ACTIVE";
  /** Player who already holds the requested name in this room. */
  nameOwnerId: string | null;
  /** Player this device joined the room as before, if any. */
  devicePlayerId?: string;
};

/**
 * In the lobby a name belongs to the device that took it. Once the game is running
 * nobody new can join, so a known name is a player coming back, maybe from another device.
 */
export function decideJoin({
  phase,
  nameOwnerId,
  devicePlayerId,
}: JoinRequest): JoinDecision {
  if (phase === "ACTIVE") {
    return nameOwnerId ? "return" : "not_in_session";
  }
  if (!nameOwnerId) {
    return "create";
  }
  return nameOwnerId === devicePlayerId ? "return" : "name_taken";
}
