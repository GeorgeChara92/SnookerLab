import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { MatchesListScreen } from "../screens/matches/MatchesListScreen";
import { OpponentMatchesScreen } from "../screens/matches/OpponentMatchesScreen";
import { MatchDetailScreen } from "../screens/matches/MatchDetailScreen";
import { NewMatchScreen } from "../screens/matches/NewMatchScreen";
import { NewTournamentScreen } from "../screens/matches/NewTournamentScreen";
import { TournamentDetailScreen } from "../screens/matches/TournamentDetailScreen";
import { NewLeagueScreen } from "../screens/matches/NewLeagueScreen";
import { LeagueDetailScreen } from "../screens/matches/LeagueDetailScreen";
import { LiveFrameScoringScreen } from "../screens/matches/LiveFrameScoringScreen";
import { MatchCompleteScreen } from "../screens/matches/MatchCompleteScreen";
import { ScanSnookerScreen } from "../screens/matches/ScanSnookerScreen";
import { RecordSnookerScreen } from "../screens/matches/RecordSnookerScreen";
import { MatchesStackParamList } from "../types";
import { useAppStackScreenOptions } from "./stackOptions";
import { PlayerRootHeader } from "./PlayerRootHeader";

const Stack = createNativeStackNavigator<MatchesStackParamList>();

export const MatchesNavigator = () => {
  const screenOptions = useAppStackScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="MatchesList"
        component={MatchesListScreen}
        options={{ title: "Matches", header: PlayerRootHeader }}
      />
      <Stack.Screen name="OpponentMatches" component={OpponentMatchesScreen} options={{ title: "Opponent History" }} />
      <Stack.Screen name="MatchDetail" component={MatchDetailScreen} options={{ title: "Match Details" }} />
      <Stack.Screen name="LiveFrameScoring" component={LiveFrameScoringScreen} options={{ title: "Live Frame" }} />
      <Stack.Screen
        name="MatchComplete"
        component={MatchCompleteScreen}
        options={{ headerShown: false, title: "Match overview" }}
      />
      <Stack.Screen name="ScanSnooker" component={ScanSnookerScreen} options={{ title: "Scan snooker" }} />
      <Stack.Screen name="RecordSnooker" component={RecordSnookerScreen} options={{ title: "Record a snooker" }} />
      <Stack.Screen name="NewMatch" component={NewMatchScreen} options={{ title: "New Match" }} />
      <Stack.Screen name="NewTournament" component={NewTournamentScreen} options={{ title: "New Tournament" }} />
      <Stack.Screen name="TournamentDetail" component={TournamentDetailScreen} options={{ title: "Tournament" }} />
      <Stack.Screen name="NewLeague" component={NewLeagueScreen} options={{ title: "New League" }} />
      <Stack.Screen name="LeagueDetail" component={LeagueDetailScreen} options={{ title: "League" }} />
    </Stack.Navigator>
  );
};
