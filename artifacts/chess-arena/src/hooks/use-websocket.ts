import { useState, useEffect, useCallback, useRef } from 'react';

type WebSocketMessage =
  | { type: 'join'; roomCode: string; userId: number }
  | { type: 'move'; gameId: string; move: { from: string; to: string; promotion?: string } }
  | { type: 'gameStart'; gameId: string; whiteId: number; blackId: number }
  | { type: 'error'; message: string };

export function useWebSocket(roomCode?: string, gameId?: string, userId?: number) {
  const [status, setStatus] = useState<'Connecting' | 'Connected' | 'Disconnected'>('Disconnected');
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setStatus('Connecting');
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setStatus('Connected');
      if (roomCode && userId) {
        ws.send(JSON.stringify({ type: 'join', roomCode, userId }));
      }
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as WebSocketMessage;
        setLastMessage(message);
      } catch (e) {
        console.error('Failed to parse WebSocket message', e);
      }
    };

    ws.onclose = () => {
      setStatus('Disconnected');
      // Optional: implement reconnect logic
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setStatus('Disconnected');
    };

    wsRef.current = ws;
  }, [roomCode, userId]);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  const sendMessage = useCallback((message: WebSocketMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket is not connected');
    }
  }, []);

  return { status, lastMessage, sendMessage, connect };
}
