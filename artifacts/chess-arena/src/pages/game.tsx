import { useEffect, useState, useCallback, useRef } from "react";
import { useLocation, useParams, Link } from "wouter";
import { 
  useGetGame, 
  useAddMove, 
  useResignGame,
  getGetGameQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ChessBoard } from "@/components/chess-board";
import { useAuth } from "@/lib/auth-context";
import { useStockfish } from "@/hooks/use-stockfish";
import { useWebSocket } from "@/hooks/use-websocket";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Flag, Handshake, ChevronLeft, Bot, User as UserIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Chess } from "chess.js";

export default function GamePage() {
  const { gameId } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [chess] = useState(new Chess());
  const [fen, setFen] = useState(chess.fen());
  const [history, setHistory] = useState<{san: string, color: string}[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: game, isLoading } = useGetGame(gameId as string, {
    query: {
      enabled: !!gameId,
      queryKey: getGetGameQueryKey(gameId as string)
    }
  });

  const addMove = useAddMove();
  const resignGame = useResignGame();

  const { getBestMove, isReady: stockfishReady } = useStockfish(game?.aiDifficulty || 8);
  const { lastMessage, sendMessage, status: wsStatus } = useWebSocket(undefined, gameId, user?.id);

  // Sync game state from API
  useEffect(() => {
    if (game && game.pgn) {
      try {
        chess.loadPgn(game.pgn);
        setFen(chess.fen());
        setHistory(chess.history({ verbose: true }).map(m => ({ san: m.san, color: m.color })));
      } catch (e) {
        console.error("Failed to load PGN", e);
      }
    }
  }, [game?.pgn, chess]);

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage?.type === "move" && lastMessage.gameId === gameId) {
      const { move } = lastMessage;
      try {
        const m = chess.move(move);
        if (m) {
          setFen(chess.fen());
          setHistory(chess.history({ verbose: true }).map(m => ({ san: m.san, color: m.color })));
        }
      } catch (e) {
        console.error("Invalid move received via WS", e);
      }
    }
  }, [lastMessage, chess, gameId]);

  // Scroll to bottom of history
  useEffect(() => {
    if (scrollRef.current) {
      const scrollArea = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollArea) {
        scrollArea.scrollTop = scrollArea.scrollHeight;
      }
    }
  }, [history]);

  const handleMove = async (move: { from: string; to: string; promotion?: string }) => {
    if (!game || game.status !== "active") return;
    
    // Check if it's player's turn
    const isWhiteTurn = chess.turn() === 'w';
    const isPlayerWhite = game.whitePlayerId === user?.id;
    const isPlayerBlack = game.blackPlayerId === user?.id;
    
    if (game.gameType !== "local") {
      if (isWhiteTurn && !isPlayerWhite) return;
      if (!isWhiteTurn && !isPlayerBlack) return;
    }

    try {
      const result = chess.move(move);
      if (!result) return;
      
      const newFen = chess.fen();
      const newPgn = chess.pgn();
      setFen(newFen);
      setHistory(chess.history({ verbose: true }).map(m => ({ san: m.san, color: m.color })));

      // Send move to API
      await addMove.mutateAsync({
        id: gameId as string,
        data: { move: result.san, fen: newFen, pgn: newPgn }
      });

      // Send to WS if multiplayer
      if (game.gameType === "vs_human") {
        sendMessage({ type: 'move', gameId: gameId as string, move });
      }

      // Invalidate to get updated status (checkmate, etc)
      queryClient.invalidateQueries({ queryKey: getGetGameQueryKey(gameId as string) });

    } catch (e) {
      console.error("Move error:", e);
      // Revert if invalid
      setFen(chess.fen());
    }
  };

  // AI Move triggered by effect when it's AI's turn
  useEffect(() => {
    const makeAiMove = async () => {
      if (!game || game.status !== "active" || game.gameType !== "vs_ai" || !stockfishReady) return;

      const isAiTurn = (chess.turn() === 'w' && game.whitePlayerId === null) || 
                       (chess.turn() === 'b' && game.blackPlayerId === null);
      
      if (isAiTurn) {
        try {
          const bestMove = await getBestMove(chess.fen());
          if (bestMove) {
            const from = bestMove.substring(0, 2);
            const to = bestMove.substring(2, 4);
            const promotion = bestMove.length > 4 ? bestMove[4] : undefined;
            
            handleMove({ from, to, promotion });
          }
        } catch (e) {
          console.error("AI move failed:", e);
        }
      }
    };

    makeAiMove();
  }, [fen, game?.status, game?.gameType, stockfishReady, getBestMove]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleResign = async () => {
    if (!gameId) return;
    try {
      await resignGame.mutateAsync({ id: gameId });
      queryClient.invalidateQueries({ queryKey: getGetGameQueryKey(gameId) });
      toast({ title: "Game Resigned", description: "You have resigned the game." });
    } catch (e) {
      toast({ title: "Error", description: "Could not resign game", variant: "destructive" });
    }
  };

  if (isLoading || !game) {
    return <div className="p-12 text-center">Loading game...</div>;
  }

  const isWhite = game.whitePlayerId === user?.id || game.gameType === "local";
  const orientation = isWhite ? "white" : "black";
  
  const whiteName = game.whiteUsername || (game.gameType === "vs_ai" ? "Stockfish" : "Guest");
  const blackName = game.blackUsername || (game.gameType === "vs_ai" ? "Stockfish" : "Guest");

  // Pair history for display (1. e4 e5)
  const pairedHistory = [];
  for (let i = 0; i < history.length; i += 2) {
    pairedHistory.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: history[i]?.san,
      black: history[i+1]?.san
    });
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/play">
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
        </Link>
        <div className="flex items-center gap-4">
          <Badge variant={game.status === 'active' ? 'default' : 'secondary'} className="uppercase">
            {game.status}
          </Badge>
          {game.gameType === "vs_human" && (
            <Badge variant="outline" className={wsStatus === 'Connected' ? 'text-green-500' : 'text-yellow-500'}>
              {wsStatus}
            </Badge>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-8">
        <div className="flex flex-col gap-4">
          {/* Opponent Info (Top) */}
          <div className="flex items-center justify-between px-4 py-2 bg-card rounded-lg border border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                {orientation === "white" ? 
                  (game.gameType === "vs_ai" ? <Bot className="w-5 h-5" /> : <UserIcon className="w-5 h-5" />) : 
                  <UserIcon className="w-5 h-5" />
                }
              </div>
              <div>
                <div className="font-semibold">{orientation === "white" ? blackName : whiteName}</div>
                <div className="text-xs text-muted-foreground">{orientation === "white" ? "Black" : "White"}</div>
              </div>
            </div>
          </div>

          <div className="w-full relative group">
            <ChessBoard 
              fen={fen} 
              onMove={handleMove} 
              orientation={orientation}
              skin={user?.activeSkin}
              disabled={game.status !== "active"}
            />
            {game.status !== "active" && (
              <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] flex flex-col items-center justify-center rounded-lg z-10">
                <div className="bg-card p-6 rounded-xl border border-border shadow-2xl text-center max-w-xs">
                  <h3 className="text-2xl font-bold mb-2">Game Over</h3>
                  <p className="text-muted-foreground mb-4">
                    Result: <span className="font-semibold text-foreground capitalize">{game.result}</span>
                  </p>
                  <div className="flex flex-col gap-2">
                    <Link href={`/analysis/${game.id}`}>
                      <Button className="w-full">Analyze Game</Button>
                    </Link>
                    <Link href="/play">
                      <Button variant="outline" className="w-full">Play Again</Button>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Player Info (Bottom) */}
          <div className="flex items-center justify-between px-4 py-2 bg-card rounded-lg border border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                {orientation === "black" ? 
                  (game.gameType === "vs_ai" ? <Bot className="w-5 h-5" /> : <UserIcon className="w-5 h-5" />) : 
                  <UserIcon className="w-5 h-5" />
                }
              </div>
              <div>
                <div className="font-semibold">{orientation === "white" ? whiteName : blackName}</div>
                <div className="text-xs text-muted-foreground">{orientation === "white" ? "White" : "Black"}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-4 h-full">
          <Card className="flex-1 flex flex-col overflow-hidden bg-card/50 backdrop-blur-sm border-border">
            <CardHeader className="py-3 px-4 border-b border-border/50">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span>Move History</span>
                <span className="text-xs text-muted-foreground font-normal bg-secondary px-2 py-0.5 rounded-full">
                  {history.length} moves
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 relative" ref={scrollRef}>
              <ScrollArea className="absolute inset-0 p-4">
                <table className="w-full text-sm">
                  <tbody>
                    {pairedHistory.map((row) => (
                      <tr key={row.moveNumber} className="border-b border-border/20 last:border-0 hover:bg-secondary/30">
                        <td className="py-1 px-2 text-muted-foreground w-8 select-none">
                          {row.moveNumber}.
                        </td>
                        <td className="py-1 px-2 font-mono font-medium text-foreground">
                          {row.white}
                        </td>
                        <td className="py-1 px-2 font-mono font-medium text-foreground">
                          {row.black || ""}
                        </td>
                      </tr>
                    ))}
                    {history.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-muted-foreground text-sm italic">
                          Game started. Make the first move.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </ScrollArea>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              className="w-full bg-card/50 hover:bg-destructive hover:text-destructive-foreground border-border"
              disabled={game.status !== "active"}
              onClick={handleResign}
            >
              <Flag className="w-4 h-4 mr-2" />
              Resign
            </Button>
            <Button 
              variant="outline" 
              className="w-full bg-card/50 border-border"
              disabled={game.status !== "active"}
            >
              <Handshake className="w-4 h-4 mr-2" />
              Draw
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}