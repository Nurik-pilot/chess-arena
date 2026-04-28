import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Play from "@/pages/play";
import Game from "@/pages/game";
import Room from "@/pages/room";
import Leaderboard from "@/pages/leaderboard";
import Profile from "@/pages/profile";
import MyProfile from "@/pages/my-profile";
import Analysis from "@/pages/analysis";
import Login from "@/pages/login";
import Register from "@/pages/register";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/play" component={Play} />
        <Route path="/game/:gameId" component={Game} />
        <Route path="/room/:roomCode" component={Room} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route path="/profile/me" component={MyProfile} />
        <Route path="/profile/:userId" component={Profile} />
        <Route path="/analysis/:gameId" component={Analysis} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;