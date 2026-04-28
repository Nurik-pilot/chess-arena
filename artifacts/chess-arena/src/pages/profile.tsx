import { useParams, Link } from "wouter";
import { useGetUserProfile, useGetUserStats, getGetUserProfileQueryKey, getGetUserStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, User, MapPin, Activity, Calendar, Trophy, Swords, ChevronLeft } from "lucide-react";

export default function Profile() {
  const { userId } = useParams();
  const id = parseInt(userId || "0", 10);

  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile(id, {
    query: { enabled: !!id, queryKey: getGetUserProfileQueryKey(id) }
  });

  const { data: stats, isLoading: isStatsLoading } = useGetUserStats(id, {
    query: { enabled: !!id, queryKey: getGetUserStatsQueryKey(id) }
  });

  if (isProfileLoading || isStatsLoading) {
    return <div className="p-12 text-center">Loading profile...</div>;
  }

  if (!profile) {
    return <div className="p-12 text-center text-destructive">User not found</div>;
  }

  const joinDate = new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="mb-6">
        <Link href="/leaderboard">
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Leaderboard
          </Button>
        </Link>
      </div>

      <div className="grid md:grid-cols-[1fr_2fr] gap-8">
        {/* Left Column: ID & Quick Stats */}
        <div className="space-y-6">
          <Card className="bg-card/50 backdrop-blur-sm border-border overflow-hidden">
            <div className="h-24 bg-gradient-to-b from-primary/20 to-transparent" />
            <CardContent className="pt-0 relative px-6 pb-6 text-center">
              <div className="mx-auto -mt-12 w-24 h-24 rounded-full border-4 border-card bg-secondary flex items-center justify-center mb-4">
                <User className="w-10 h-10 text-muted-foreground" />
              </div>
              <h1 className="text-2xl font-serif font-bold mb-1 flex items-center justify-center gap-2">
                {profile.username}
                {profile.isPro && <Crown className="w-5 h-5 text-primary" />}
              </h1>
              {profile.city && (
                <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-4">
                  <MapPin className="w-3 h-3" />
                  {profile.city}{profile.country ? `, ${profile.country}` : ''}
                </div>
              )}
              
              <div className="flex flex-col gap-2 mt-6 pt-6 border-t border-border/50">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground flex items-center gap-2"><Calendar className="w-4 h-4" /> Joined</span>
                  <span className="font-medium">{joinDate}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground flex items-center gap-2"><Swords className="w-4 h-4" /> Games</span>
                  <span className="font-medium">{profile.gamesPlayed}</span>
                </div>
                {stats?.favoriteOpening && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground flex items-center gap-2"><Trophy className="w-4 h-4" /> Opening</span>
                    <span className="font-medium truncate max-w-[120px]" title={stats.favoriteOpening}>{stats.favoriteOpening}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Deep Stats & Games */}
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="bg-card/50 border-border">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center justify-center text-center h-full">
                <div className="text-sm text-muted-foreground mb-1 font-medium">Rating</div>
                <div className="text-3xl font-mono font-bold text-primary">{profile.elo}</div>
                {stats?.eloChange30d ? (
                  <div className={`text-xs mt-1 font-medium ${stats.eloChange30d > 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {stats.eloChange30d > 0 ? '+' : ''}{stats.eloChange30d} this month
                  </div>
                ) : null}
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center justify-center text-center h-full">
                <div className="text-sm text-muted-foreground mb-1 font-medium">Win Rate</div>
                <div className="text-3xl font-bold">{Math.round(profile.winRate * 100)}%</div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center justify-center text-center h-full">
                <div className="text-sm text-muted-foreground mb-1 font-medium">Record</div>
                <div className="text-xl font-semibold mt-1">
                  <span className="text-green-500">{profile.wins}</span> - <span className="text-red-500">{profile.losses}</span> - <span className="text-slate-400">{profile.draws}</span>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center justify-center text-center h-full">
                <div className="text-sm text-muted-foreground mb-1 font-medium">Streak</div>
                <div className="text-3xl font-bold">{stats?.currentStreak || 0}</div>
                <div className="text-xs text-muted-foreground mt-1">Best: {stats?.longestWinStreak || 0}</div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Recent Games
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/50">
                {stats?.recentGames?.map((game) => {
                  const isWhite = game.whiteUsername === profile.username;
                  const opponent = isWhite ? game.blackUsername : game.whiteUsername;
                  const won = game.result === (isWhite ? 'white' : 'black');
                  const draw = game.result === 'draw';
                  
                  return (
                    <div key={game.id} className="p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`w-2 h-10 rounded-full ${won ? 'bg-green-500' : draw ? 'bg-slate-500' : 'bg-red-500'}`} />
                        <div>
                          <div className="font-semibold text-lg">
                            vs {opponent || 'Stockfish'}
                          </div>
                          <div className="text-sm text-muted-foreground flex gap-3">
                            <span className="capitalize">{game.gameType.replace('_', ' ')}</span>
                            <span>•</span>
                            <span>{game.moveCount} moves</span>
                            <span>•</span>
                            <span>{new Date(game.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <Link href={`/game/${game.id}`}>
                        <Button variant="secondary" size="sm">View</Button>
                      </Link>
                    </div>
                  );
                })}
                {(!stats?.recentGames || stats.recentGames.length === 0) && (
                  <div className="p-8 text-center text-muted-foreground italic">
                    No recent games played.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}