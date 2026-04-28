import { useGetGlobalLeaderboard, getGetGlobalLeaderboardQueryKey, useGetLeaderboardStats, getGetLeaderboardStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Trophy, Users, Activity, MapPin } from "lucide-react";
import { Link } from "wouter";

export default function Leaderboard() {
  const { data: stats } = useGetLeaderboardStats({
    query: { queryKey: getGetLeaderboardStatsQueryKey() }
  });

  const { data: leaderboard, isLoading } = useGetGlobalLeaderboard(
    { limit: 50 },
    { query: { queryKey: getGetGlobalLeaderboardQueryKey({ limit: 50 }) } }
  );

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="mb-12">
        <h1 className="text-4xl font-serif font-bold mb-4 flex items-center gap-3">
          <Trophy className="w-8 h-8 text-primary" />
          Global Leaderboard
        </h1>
        <p className="text-muted-foreground text-lg">The strongest players in the arena.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-medium flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              Total Players
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.totalPlayers || "-"}</div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-medium flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Total Games
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.totalGames || "-"}</div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-medium flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              Top City
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold truncate" title={stats?.topCity || "-"}>
              {stats?.topCity || "-"}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground font-medium flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Avg ELO
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{Math.round(stats?.avgElo || 0) || "-"}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-muted-foreground">Loading rankings...</div>
        ) : (
          <Table>
            <TableHeader className="bg-secondary/50">
              <TableRow className="border-border/50">
                <TableHead className="w-16 text-center">Rank</TableHead>
                <TableHead>Player</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Games</TableHead>
                <TableHead className="text-right">Win %</TableHead>
                <TableHead className="text-right text-primary font-bold">ELO</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaderboard?.entries.map((entry) => (
                <TableRow key={entry.userId} className="border-border/50 hover:bg-secondary/30">
                  <TableCell className="text-center font-bold text-muted-foreground">
                    {entry.rank <= 3 ? (
                      <span className={`inline-flex w-6 h-6 items-center justify-center rounded-full text-xs ${
                        entry.rank === 1 ? 'bg-yellow-500/20 text-yellow-500' :
                        entry.rank === 2 ? 'bg-slate-300/20 text-slate-300' :
                        'bg-amber-700/20 text-amber-600'
                      }`}>
                        {entry.rank}
                      </span>
                    ) : (
                      entry.rank
                    )}
                  </TableCell>
                  <TableCell>
                    <Link href={`/profile/${entry.userId}`} className="flex items-center gap-2 hover:text-primary transition-colors">
                      <span className="font-semibold text-base">{entry.username}</span>
                      {entry.isPro && <Crown className="w-4 h-4 text-primary" />}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.city ? `${entry.city}${entry.country ? `, ${entry.country}` : ''}` : '-'}
                  </TableCell>
                  <TableCell className="text-right">{entry.gamesPlayed}</TableCell>
                  <TableCell className="text-right">
                    {entry.gamesPlayed > 0 ? Math.round((entry.wins / entry.gamesPlayed) * 100) : 0}%
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold text-primary text-lg">
                    {entry.elo}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}