import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCreateGame, useCreateRoom } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Bot, Users, MonitorSmartphone, Loader2 } from "lucide-react";

export default function Play() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<number>(8); // Medium
  
  const createGame = useCreateGame();
  const createRoom = useCreateRoom();

  const handleCreateAiGame = async () => {
    try {
      const game = await createGame.mutateAsync({
        data: {
          gameType: "vs_ai",
          aiDifficulty: difficulty,
        }
      });
      setLocation(`/game/${game.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateLocalGame = async () => {
    try {
      const game = await createGame.mutateAsync({
        data: {
          gameType: "local",
        }
      });
      setLocation(`/game/${game.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateRoom = async () => {
    try {
      const room = await createRoom.mutateAsync({
        data: {
          hostColor: "random"
        }
      });
      setLocation(`/room/${room.code}`);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-serif font-bold mb-4">Choose Game Mode</h1>
        <p className="text-muted-foreground text-lg">Select how you want to play today.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Play AI */}
        <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
          <DialogTrigger asChild>
            <Card className="cursor-pointer hover:border-primary/50 transition-colors bg-card/50 backdrop-blur-sm group">
              <CardHeader className="text-center">
                <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Bot className="w-8 h-8 text-primary" />
                </div>
                <CardTitle>Play vs AI</CardTitle>
                <CardDescription>Challenge Stockfish at various difficulties</CardDescription>
              </CardHeader>
            </Card>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Select AI Difficulty</DialogTitle>
              <DialogDescription>Choose your opponent's strength.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 py-4">
              {[
                { label: "Easy", level: 2, desc: "New to chess" },
                { label: "Medium", level: 8, desc: "Casual player" },
                { label: "Hard", level: 15, desc: "Club player" },
                { label: "Master", level: 20, desc: "Expert" }
              ].map((lvl) => (
                <Button
                  key={lvl.level}
                  variant={difficulty === lvl.level ? "default" : "outline"}
                  className="h-auto flex-col py-4 items-center justify-center"
                  onClick={() => setDifficulty(lvl.level)}
                >
                  <span className="font-bold text-lg">{lvl.label}</span>
                  <span className="text-xs opacity-80">{lvl.desc}</span>
                </Button>
              ))}
            </div>
            <Button onClick={handleCreateAiGame} disabled={createGame.isPending} className="w-full">
              {createGame.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Start Game
            </Button>
          </DialogContent>
        </Dialog>

        {/* Play Online */}
        <Card 
          className="cursor-pointer hover:border-primary/50 transition-colors bg-card/50 backdrop-blur-sm group"
          onClick={handleCreateRoom}
        >
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Users className="w-8 h-8 text-primary" />
            </div>
            <CardTitle>Play a Friend</CardTitle>
            <CardDescription>Create a private room and share the link</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-8">
            {createRoom.isPending && <Loader2 className="w-6 h-6 text-primary animate-spin" />}
          </CardContent>
        </Card>

        {/* Play Local */}
        <Card 
          className="cursor-pointer hover:border-primary/50 transition-colors bg-card/50 backdrop-blur-sm group"
          onClick={handleCreateLocalGame}
        >
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <MonitorSmartphone className="w-8 h-8 text-primary" />
            </div>
            <CardTitle>Pass & Play</CardTitle>
            <CardDescription>Two players on the same device</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-8">
            {createGame.isPending && <Loader2 className="w-6 h-6 text-primary animate-spin" />}
          </CardContent>
        </Card>
      </div>

      {!user && (
        <div className="mt-12 text-center p-6 rounded-lg bg-secondary/30 border border-border">
          <h3 className="font-medium text-lg mb-2">Want to save your games?</h3>
          <p className="text-muted-foreground mb-4">Create an account to track your ELO and analyze your games.</p>
          <div className="flex justify-center gap-4">
            <Link href="/login"><Button variant="outline">Log In</Button></Link>
            <Link href="/register"><Button>Sign Up</Button></Link>
          </div>
        </div>
      )}
    </div>
  );
}