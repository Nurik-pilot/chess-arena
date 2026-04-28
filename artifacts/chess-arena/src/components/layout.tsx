import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Button } from "./ui/button";
import { User, Trophy, LogOut, Settings, Play, Home, Crown } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground selection:bg-primary/30">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded bg-primary text-primary-foreground flex items-center justify-center font-serif text-xl font-bold group-hover:bg-primary/90 transition-colors">
              ♞
            </div>
            <span className="font-serif font-bold text-xl tracking-tight">Arena</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link href="/" className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${location === '/' ? 'bg-secondary text-secondary-foreground' : 'hover:bg-secondary/50 text-muted-foreground hover:text-foreground'}`}>
              Home
            </Link>
            <Link href="/play" className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${location === '/play' ? 'bg-secondary text-secondary-foreground' : 'hover:bg-secondary/50 text-muted-foreground hover:text-foreground'}`}>
              Play
            </Link>
            <Link href="/leaderboard" className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${location === '/leaderboard' ? 'bg-secondary text-secondary-foreground' : 'hover:bg-secondary/50 text-muted-foreground hover:text-foreground'}`}>
              Leaderboard
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                {!user.isPro && (
                  <Button variant="outline" size="sm" className="hidden sm:flex border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground">
                    <Crown className="w-4 h-4 mr-2" />
                    Upgrade
                  </Button>
                )}
                <div className="flex items-center gap-2 border-l border-border/50 pl-4">
                  <div className="text-right hidden sm:block">
                    <div className="text-sm font-medium leading-none">{user.username}</div>
                    <div className="text-xs text-muted-foreground">{user.elo} ELO</div>
                  </div>
                  <Link href="/profile/me">
                    <Button variant="ghost" size="icon" className="rounded-full bg-secondary/50 hover:bg-secondary">
                      <User className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button variant="ghost" size="icon" onClick={() => logout()} className="text-muted-foreground hover:text-destructive">
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm">Log in</Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Sign up</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col relative">
        {children}
      </main>

      <footer className="border-t border-border/50 py-8 bg-card/30">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Chess Arena. For those who play to win.</p>
        </div>
      </footer>
    </div>
  );
}