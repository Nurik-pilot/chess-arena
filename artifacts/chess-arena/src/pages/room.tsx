import { useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useGetRoom, getGetRoomQueryKey } from "@workspace/api-client-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Copy, Users } from "lucide-react";

export default function Room() {
  const { roomCode } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: room, isLoading } = useGetRoom(roomCode as string, {
    query: {
      enabled: !!roomCode,
      queryKey: getGetRoomQueryKey(roomCode as string),
      refetchInterval: 2000, // Poll for updates while waiting
    }
  });

  const { lastMessage } = useWebSocket(roomCode, undefined, user?.id);

  useEffect(() => {
    if (room?.gameId) {
      setLocation(`/game/${room.gameId}`);
    }
  }, [room?.gameId, setLocation]);

  useEffect(() => {
    if (lastMessage?.type === 'gameStart') {
      setLocation(`/game/${lastMessage.gameId}`);
    }
  }, [lastMessage, setLocation]);

  const copyLink = () => {
    const url = `${window.location.origin}/room/${roomCode}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link copied", description: "Share this link with your opponent" });
  };

  if (isLoading) {
    return <div className="p-12 text-center flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!room) {
    return <div className="p-12 text-center text-destructive">Room not found</div>;
  }

  return (
    <div className="container mx-auto px-4 py-24 max-w-md flex-1 flex items-center justify-center">
      <Card className="w-full bg-card/50 backdrop-blur-sm border-border text-center overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-primary animate-pulse" />
        <CardHeader className="pt-10">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <Users className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-serif">Waiting for Opponent</CardTitle>
          <CardDescription className="text-base">
            Share this link with your friend to start playing.
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-10 space-y-6">
          <div className="flex gap-2">
            <Input 
              readOnly 
              value={`${window.location.origin}/room/${roomCode}`} 
              className="bg-background/50 font-mono text-sm"
            />
            <Button variant="secondary" onClick={copyLink}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            Waiting for player to join...
          </div>
        </CardContent>
      </Card>
    </div>
  );
}