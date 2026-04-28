import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useGetGlobalLeaderboard } from "@workspace/api-client-react";
import { getGetGlobalLeaderboardQueryKey } from "@workspace/api-client-react";
import { Crown, Zap, Activity, Users, ChevronRight } from "lucide-react";

export default function Home() {
  const { data: leaderboard } = useGetGlobalLeaderboard(
    { limit: 5 },
    { query: { queryKey: getGetGlobalLeaderboardQueryKey({ limit: 5 }) } }
  );

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 overflow-hidden flex-1 flex flex-col justify-center">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1529699211952-734e80c4d42b?q=80&w=2071&auto=format&fit=crop')] bg-cover bg-center opacity-5" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background to-background" />
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <h1 className="text-5xl md:text-7xl font-serif font-bold tracking-tight text-foreground">
              Master the <span className="text-primary">Arena</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Step into a focused environment built for serious improvement. Face opponents, analyze your mistakes, and climb the ranks.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link href="/play">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 bg-primary hover:bg-primary/90 text-primary-foreground">
                  <PlayIcon className="w-5 h-5 mr-2" />
                  Enter Arena
                </Button>
              </Link>
              <Link href="/register">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-14 px-8 border-border hover:bg-secondary">
                  Create Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-card/30 border-y border-border/50">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-background border border-border hover:border-primary/50 transition-colors group">
              <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Activity className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Post-Game Analysis</h3>
              <p className="text-muted-foreground leading-relaxed">
                Learn from every move with our Stockfish-powered analysis. Identify blunders, find brilliant tactics, and track your accuracy.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-background border border-border hover:border-primary/50 transition-colors group">
              <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Intense Competition</h3>
              <p className="text-muted-foreground leading-relaxed">
                Play against friends in private rooms or challenge our AI across multiple difficulties. Pure focus, no distractions.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-background border border-border hover:border-primary/50 transition-colors group">
              <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Global Leaderboards</h3>
              <p className="text-muted-foreground leading-relaxed">
                Track your ELO, compare against players in your city, and climb the ranks. Every game counts towards your legacy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Leaderboard Teaser */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-serif font-bold">Top Players</h2>
                <p className="text-muted-foreground mt-2">The current masters of the arena.</p>
              </div>
              <Link href="/leaderboard">
                <Button variant="ghost" className="group">
                  View Full
                  <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>

            <Card className="border-border bg-card/50 overflow-hidden backdrop-blur-sm">
              <div className="divide-y divide-border/50">
                {leaderboard?.entries?.map((entry) => (
                  <div key={entry.userId} className="flex items-center p-4 hover:bg-secondary/50 transition-colors">
                    <div className="w-12 text-center font-bold text-muted-foreground">
                      #{entry.rank}
                    </div>
                    <div className="flex-1 flex items-center gap-3">
                      <div className="font-medium text-lg">{entry.username}</div>
                      {entry.isPro && <Crown className="w-4 h-4 text-primary" />}
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-primary">{entry.elo}</div>
                      <div className="text-xs text-muted-foreground">ELO</div>
                    </div>
                  </div>
                ))}
                {!leaderboard?.entries?.length && (
                  <div className="p-8 text-center text-muted-foreground">
                    Loading rankings...
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

function PlayIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  );
}