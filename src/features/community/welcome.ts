import { safeStorage } from "../../utils/storage";

/**
 * Whether a player has been shown their community profile on their first visit to Community.
 * Kept on the phone, per account: on a new phone it is shown once more, which does no harm.
 */
const keyFor = (userId: string) => `community-welcomed:${userId}`;

export const wasWelcomed = async (userId: string) => (await safeStorage.getItem(keyFor(userId))) === "1";

export const markWelcomed = (userId: string) => safeStorage.setItem(keyFor(userId), "1");
