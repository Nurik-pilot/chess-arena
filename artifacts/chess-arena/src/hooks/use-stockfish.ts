import { useState, useEffect, useRef, useCallback } from 'react';

export function useStockfish(difficulty: number = 8) {
  const [isReady, setIsReady] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const resolveMoveRef = useRef<((move: string) => void) | null>(null);

  useEffect(() => {
    // Load Stockfish from CDN via a blob to avoid CORS worker issues if needed
    // or just direct URL if the CDN supports it.
    const loadWorker = async () => {
      try {
        const response = await fetch('https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish.js');
        const text = await response.text();
        const blob = new Blob([text], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        
        const worker = new Worker(url);
        
        worker.onmessage = (e) => {
          const msg = e.data;
          if (msg === 'uciok') {
            setIsReady(true);
          } else if (typeof msg === 'string' && msg.startsWith('bestmove')) {
            const move = msg.split(' ')[1];
            if (resolveMoveRef.current) {
              resolveMoveRef.current(move);
              resolveMoveRef.current = null;
            }
          }
        };

        worker.postMessage('uci');
        workerRef.current = worker;
      } catch (err) {
        console.error('Failed to load Stockfish worker', err);
      }
    };

    loadWorker();

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, []);

  const getBestMove = useCallback(async (fen: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current || !isReady) {
        reject(new Error('Stockfish is not ready'));
        return;
      }

      resolveMoveRef.current = resolve;
      workerRef.current.postMessage(`position fen ${fen}`);
      workerRef.current.postMessage(`go depth ${difficulty}`);
    });
  }, [isReady, difficulty]);

  return { isReady, getBestMove };
}
