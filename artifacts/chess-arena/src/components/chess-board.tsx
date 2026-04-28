import { useState, useEffect } from "react";
import { Chess, Square, Move } from "chess.js";

interface ChessBoardProps {
  fen: string;
  onMove?: (move: { from: string; to: string; promotion?: string }) => void;
  orientation?: "white" | "black";
  skin?: string;
  disabled?: boolean;
}

const PIECE_SYMBOLS: Record<string, string> = {
  p: "♟", n: "♞", b: "♝", r: "♜", q: "♛", k: "♚",
  P: "♙", N: "♘", B: "♗", R: "♖", Q: "♕", K: "♔",
};

export function ChessBoard({ fen, onMove, orientation = "white", skin = "Classic", disabled = false }: ChessBoardProps) {
  const [game, setGame] = useState(new Chess(fen));
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);

  useEffect(() => {
    try {
      setGame(new Chess(fen));
    } catch (e) {
      console.error("Invalid FEN:", fen);
    }
  }, [fen]);

  const handleSquareClick = (square: string) => {
    if (disabled) return;

    if (selectedSquare) {
      // Try to move
      const move = legalMoves.find((m) => m.to === square);
      if (move) {
        const isPromotion = move.flags.includes("p");
        if (onMove) {
          onMove({
            from: selectedSquare,
            to: square,
            promotion: isPromotion ? "q" : undefined, // Simplify promotion to queen for now
          });
        }
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }
    }

    // Select piece
    const piece = game.get(square as Square);
    if (piece && piece.color === orientation.charAt(0)) {
      setSelectedSquare(square);
      setLegalMoves(game.moves({ square: square as Square, verbose: true }) as Move[]);
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  };

  const board = game.board();
  const rows = orientation === "white" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = orientation === "white" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

  const getSkinClass = () => {
    switch (skin) {
      case "Neon": return "text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]";
      case "Wood": return "text-amber-700 drop-shadow-[1px_2px_2px_rgba(0,0,0,0.5)]";
      case "Crystal": return "text-blue-200 opacity-80 mix-blend-screen drop-shadow-md";
      case "Gold": return "text-transparent bg-clip-text bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-700 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]";
      default: return "text-foreground drop-shadow-sm";
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto aspect-square grid grid-rows-8 grid-cols-8 border-4 border-border/80 rounded-lg overflow-hidden shadow-2xl relative select-none bg-background">
      {rows.map((r) =>
        cols.map((c) => {
          const squareName = `${files[c]}${8 - r}`;
          const isLight = (r + c) % 2 === 0;
          const piece = board[r][c];
          
          const isSelected = selectedSquare === squareName;
          const isLegalMove = legalMoves.some((m) => m.to === squareName);
          const isCapture = isLegalMove && piece !== null;

          return (
            <div
              key={squareName}
              className={`
                relative flex items-center justify-center text-4xl sm:text-5xl md:text-6xl cursor-pointer transition-colors
                ${isLight ? "bg-[#e5dfc5] dark:bg-[#4a5568]" : "bg-[#b58863] dark:bg-[#2d3748]"}
                ${isSelected ? "bg-primary/50 dark:bg-primary/50 ring-inset ring-2 ring-primary" : ""}
                ${isLegalMove && !isCapture ? "after:content-[''] after:w-4 after:h-4 after:bg-primary/60 after:rounded-full after:absolute" : ""}
                ${isCapture ? "ring-inset ring-4 ring-primary/60" : ""}
              `}
              onClick={() => handleSquareClick(squareName)}
            >
              {piece && (
                <span className={`
                  ${piece.color === 'w' ? 'font-light' : 'font-bold'}
                  ${getSkinClass()}
                  transition-transform hover:scale-105
                `}>
                  {PIECE_SYMBOLS[piece.color === "w" ? piece.type.toUpperCase() : piece.type]}
                </span>
              )}
              {/* Coordinates */}
              {c === (orientation === "white" ? 0 : 7) && (
                <span className="absolute top-1 left-1 text-[10px] font-bold text-foreground/40">{8 - r}</span>
              )}
              {r === (orientation === "white" ? 7 : 0) && (
                <span className="absolute bottom-1 right-1 text-[10px] font-bold text-foreground/40">{files[c]}</span>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
