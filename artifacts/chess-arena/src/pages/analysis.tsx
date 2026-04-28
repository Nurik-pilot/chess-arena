import { useParams, Link } from "wouter";
import { useGetGameAnalysis, useRequestGameAnalysis, useGetGame, getGetGameAnalysisQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Bot, ChevronLeft, AlertTriangle, AlertCircle, Sparkles, CheckCircle2, ChevronRight } from "lucide-react";
import { ChessBoard } from "@/components/chess-board";
import { useState, useEffect } from "react";
import { Chess } from "chess.js";
import { useQueryClient } from "@tanstack/react-query";

export default function Analysis() {
  const { gameId } = useParams();
  const id = gameId as string;
  const queryClient = useQueryClient();

  const { data: game } = useGetGame(id, { query: { enabled: !!id } });
  
  const { data: analysis, isLoading } = useGetGameAnalysis(id, {
    query: { 
      enabled: !!id, 
      queryKey: getGetGameAnalysisQueryKey(id),
      refetchInterval: (data) => data?.status === 'processing' || data?.status === 'pending' ? 2000 : false
    }
  });

  const requestAnalysis = useRequestGameAnalysis();
  
  const [chess] = useState(new Chess());
  const [currentMove, setCurrentMove] = useState(0);
  const [fen, setFen] = useState(chess.fen());
  const [moves, setMoves] = useState<string[]>([]);

  useEffect(() => {
    if (game?.pgn) {
      const tempChess = new Chess();
      tempChess.loadPgn(game.pgn);
      setMoves(tempChess.history());
      
      // Load current move
      const playChess = new Chess();
      for(let i = 0; i < currentMove && i < moves.length; i++) {
        playChess.move(moves[i]);
      }
      setFen(playChess.fen());
    }
  }, [game?.pgn, currentMove, moves]);

  const handleRequest = async () => {
    try {
      await requestAnalysis.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetGameAnalysisQueryKey(id) });
    } catch (e) {
      console.error(e);
    }
  };

  const getMomentIcon = (type: string) => {
    switch (type) {
      case 'blunder': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'mistake': return <AlertCircle className="w-4 h-4 text-orange-500" />;
      case 'brilliant': return <Sparkles className="w-4 h-4 text-cyan-400" />;
      case 'good': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      default: return null;
    }
  };

  const getMomentColor = (type: string) => {
    switch (type) {
      case 'blunder': return 'border-red-500/50 bg-red-500/10';
      case 'mistake': return 'border-orange-500/50 bg-orange-500/10';
      case 'brilliant': return 'border-cyan-400/50 bg-cyan-400/10';
      case 'good': return 'border-green-500/50 bg-green-500/10';
      default: return 'border-border bg-secondary/20';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <Link href={`/game/${id}`}>
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Game
          </Button>
        </Link>
        <div className="font-serif font-bold text-xl flex items-center gap-2">
          <Bot className="text-primary w-6 h-6" /> AI Coach
        </div>
      </div>

      {!analysis && !isLoading && (
        <Card className="text-center py-16 bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle className="text-2xl font-serif mb-2">Request Analysis</CardTitle>
            <CardDescription className="text-lg">
              Let Stockfish 16 analyze your game to find blunders, mistakes, and brilliant moves.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="lg" onClick={handleRequest} disabled={requestAnalysis.isPending} className="bg-primary text-primary-foreground">
              {requestAnalysis.isPending ? "Starting Engine..." : "Analyze Game"}
            </Button>
          </CardContent>
        </Card>
      )}

      {(analysis?.status === 'pending' || analysis?.status === 'processing') && (
        <Card className="text-center py-16 bg-card/50 backdrop-blur-sm border-border">
          <CardContent className="flex flex-col items-center">
            <Bot className="w-16 h-16 text-primary animate-pulse mb-6" />
            <h2 className="text-2xl font-serif font-bold mb-4">Engine is thinking...</h2>
            <div className="w-64 max-w-full">
              <Progress value={analysis.status === 'processing' ? 66 : 33} className="h-2" />
            </div>
            <p className="mt-4 text-muted-foreground">Evaluating {moves.length} moves at depth 20</p>
          </CardContent>
        </Card>
      )}

      {analysis?.status === 'completed' && (
        <div className="grid lg:grid-cols-[1fr_400px] gap-8">
          <div className="flex flex-col gap-6">
            <div className="w-full relative">
              <ChessBoard fen={fen} disabled={true} />
              
              {/* Board Controls */}
              <div className="flex items-center justify-center gap-4 mt-4 bg-card p-3 rounded-lg border border-border">
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setCurrentMove(0)}
                  disabled={currentMove === 0}
                >
                  <ChevronLeft className="w-4 h-4" /><ChevronLeft className="w-4 h-4 -ml-2" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setCurrentMove(c => Math.max(0, c - 1))}
                  disabled={currentMove === 0}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="font-mono font-medium w-16 text-center">
                  {currentMove} / {moves.length}
                </div>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setCurrentMove(c => Math.min(moves.length, c + 1))}
                  disabled={currentMove === moves.length}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setCurrentMove(moves.length)}
                  disabled={currentMove === moves.length}
                >
                  <ChevronRight className="w-4 h-4 -mr-2" /><ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 h-full">
            <Card className="bg-card/50 border-border">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl">Game Report</CardTitle>
                {analysis.openingName && (
                  <CardDescription className="font-medium text-primary">
                    Opening: {analysis.openingName}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-foreground">White Accuracy</span>
                      <span className="font-mono">{analysis.accuracyWhite}%</span>
                    </div>
                    <Progress value={analysis.accuracyWhite || 0} className="h-2" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-foreground">Black Accuracy</span>
                      <span className="font-mono">{analysis.accuracyBlack}%</span>
                    </div>
                    <Progress value={analysis.accuracyBlack || 0} className="h-2 bg-secondary" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
                  <div className="text-center p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                    <div className="text-2xl font-bold text-red-500 mb-1">{analysis.blunderCount}</div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Blunders</div>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                    <div className="text-2xl font-bold text-orange-500 mb-1">{analysis.mistakeCount}</div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Mistakes</div>
                  </div>
                </div>

                {analysis.summary && (
                  <p className="text-sm leading-relaxed text-muted-foreground italic border-l-2 border-primary/50 pl-4 py-1">
                    "{analysis.summary}"
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="flex-1 flex flex-col overflow-hidden bg-card/50 border-border">
              <CardHeader className="py-3 border-b border-border/50">
                <CardTitle className="text-sm font-medium">Key Moments</CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex-1 relative">
                <ScrollArea className="absolute inset-0 p-4">
                  <div className="space-y-3">
                    {analysis.keyMoments?.map((moment, i) => (
                      <div 
                        key={i} 
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${getMomentColor(moment.type)} ${currentMove === moment.moveNumber ? 'ring-2 ring-primary scale-[1.02]' : 'hover:scale-[1.01]'}`}
                        onClick={() => setCurrentMove(moment.moveNumber)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {getMomentIcon(moment.type)}
                            <span className="font-bold font-mono text-sm">Move {moment.moveNumber}: {moment.move}</span>
                          </div>
                          <span className="text-xs uppercase font-bold opacity-80">{moment.type}</span>
                        </div>
                        <p className="text-sm opacity-90">{moment.comment}</p>
                      </div>
                    ))}
                    {(!analysis.keyMoments || analysis.keyMoments.length === 0) && (
                      <div className="text-center text-muted-foreground py-8 italic text-sm">
                        No key moments identified.
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}