type Side = { team: string; won: boolean; picks: string[]; bans: string[] };
type OverviewGame = { patch: string; blue: Side; red: Side };
export function summarizeDraft(games: readonly OverviewGame[]) {
  const champions = new Map<string, { name: string; picks: number; bans: number }>();
  const teams = new Map<string, number>();
  for (const game of games) for (const side of [game.blue, game.red]) {
    teams.set(side.team, (teams.get(side.team) ?? 0) + Number(side.won));
    for (const kind of ["picks", "bans"] as const) for (const name of side[kind]) {
      if (!name) continue;
      const row = champions.get(name) ?? { name, picks: 0, bans: 0 };
      row[kind]++; champions.set(name, row);
    }
  }
  return {
    gameCount: games.length, patchCount: new Set(games.map(game => game.patch)).size, teamCount: teams.size,
    topTeam: [...teams].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "—",
    champions: [...champions.values()].sort((a,b) => (b.picks+b.bans)-(a.picks+a.bans) || a.name.localeCompare(b.name)).slice(0,5),
  };
}
