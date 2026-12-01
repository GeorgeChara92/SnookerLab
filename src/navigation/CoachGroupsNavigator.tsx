import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { CoachGroupsListScreen } from "../screens/coach/CoachGroupsListScreen";
import { CoachGroupFormScreen } from "../screens/coach/CoachGroupFormScreen";
import { CoachGroupScreen } from "../screens/coach/CoachGroupScreen";
import { CoachGroupPostFormScreen } from "../screens/coach/CoachGroupPostFormScreen";
import { NewLeagueScreen } from "../screens/matches/NewLeagueScreen";
import { LeagueDetailScreen } from "../screens/matches/LeagueDetailScreen";
import { NewTournamentScreen } from "../screens/matches/NewTournamentScreen";
import { TournamentDetailScreen } from "../screens/matches/TournamentDetailScreen";
import type { CoachGroupsStackParamList } from "../types";
import { useAppStackScreenOptions } from "./stackOptions";
import { MaterialTopHeader } from "./MaterialTopHeader";

// MaterialTopHeader has its own "?" beside the title; the stack's "?" here would be a second one.
const noSecondHelp = () => null;

const Stack = createNativeStackNavigator<CoachGroupsStackParamList>();

/** A coach's own client groups, on their own tab: their clients, the practice content posted for
 * them, and the leagues and tournaments the coach runs for them. Kept apart from the Clients tab
 * (which is about one-to-one bookings and messaging). */
export const CoachGroupsNavigator = () => {
  const screenOptions = useAppStackScreenOptions(false);

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="GroupsList"
        component={CoachGroupsListScreen}
        // The tab's first screen wears the coach header, so the switch to player view is on every tab.
        options={{ title: "Groups", header: (props) => <MaterialTopHeader {...props} />, headerRight: noSecondHelp }}
      />
      <Stack.Screen name="CoachGroupForm" component={CoachGroupFormScreen} options={{ title: "New group" }} />
      <Stack.Screen
        name="CoachGroup"
        component={CoachGroupScreen}
        options={({ route }) => ({ title: route.params.groupName })}
      />
      <Stack.Screen name="CoachGroupPostForm" component={CoachGroupPostFormScreen} options={{ title: "New post" }} />
      <Stack.Screen name="NewLeague" component={NewLeagueScreen} options={{ title: "New League" }} />
      <Stack.Screen name="LeagueDetail" component={LeagueDetailScreen} options={{ title: "League" }} />
      <Stack.Screen name="NewTournament" component={NewTournamentScreen} options={{ title: "New Tournament" }} />
      <Stack.Screen name="TournamentDetail" component={TournamentDetailScreen} options={{ title: "Tournament" }} />
    </Stack.Navigator>
  );
};
