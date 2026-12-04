import { useEffect, useRef, useState, useCallback } from 'react';
import { QueueEntry } from '../types';

interface UseQueueWebSocketProps {
  doctorId?: number;
  userId?: number;
  onQueueUpdate?: (queue: QueueEntry[], currentToken?: string) => void;
}

export const useQueueWebSocket = ({
  doctorId,
  userId,
  onQueueUpdate,
}: UseQueueWebSocketProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);

  const connect = useCallback(() => {
    let url = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000/ws';
    const params = new URLSearchParams();
    if (doctorId) params.append('doctor_id', doctorId.toString());
    if (userId) params.append('user_id', userId.toString());
    const queryString = params.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }

    try {
      const ws = new WebSocket(url);

      ws.onopen = () => {
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);

          if (data.type === 'QUEUE_UPDATED' && onQueueUpdate) {
            onQueueUpdate(data.queue, data.current_token);
          }
        } catch (err) {
          console.error('Failed to parse WS message:', err);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        // Attempt reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 3000);
      };

      ws.onerror = (err) => {
        console.error('WebSocket connection error:', err);
        ws.close();
      };

      wsRef.current = ws;
    } catch (e) {
      console.error('WebSocket creation failed:', e);
    }
  }, [doctorId, userId, onQueueUpdate]);

  useEffect(() => {
    connect();

    // Ping interval to keep connection alive
    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send('ping');
      }
    }, 25000);

    return () => {
      clearInterval(pingInterval);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { isConnected, lastMessage };
};
