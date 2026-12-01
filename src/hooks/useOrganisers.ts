import { useEffect, useMemo } from "react";
import { isFollowed, useAuthStore } from "../store";
import { useCommunityStore } from "../store/communityStore";
import type { Tournament } from "../types";

/**
 * Loads the profiles of whoever runs the leagues and tournaments the player follows, so their
 * names show ("Run by ..."). Returns the profiles as they arrive.
 */
export const useOrganisers = (tournaments: Array<Pick<Tournament, "owner_id"> | undefined>) => {
  const me = useAuthStore((state) => state.user?.id ?? null);
  const profiles = useCommunityStore((state) => state.profiles);
  const ensureProfiles = useCommunityStore((state) => state.ensureProfiles);
  const organiserIds = useMemo(
    () =>
      [
        ...new Set(
          tournaments
            .filter((item): item is Pick<Tournament, "owner_id"> => Boolean(item) && isFollowed(item!, me))
            .map((item) => item.owner_id as string)
        ),
      ].join(","),
    [tournaments, me]
  );
  useEffect(() => {
    if (organiserIds) void ensureProfiles(organiserIds.split(","));
  }, [organiserIds, ensureProfiles]);
  return profiles;
};
