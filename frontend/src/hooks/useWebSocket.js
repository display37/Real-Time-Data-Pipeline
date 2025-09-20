import { useEffect, useRef, useState } from 'react';

export const useWebSocket = (url = 'ws://localhost:8000/ws') => {
  const [lastMessage, setLastMessage] = useState(null);
  const [readyState, setReadyState] = useState(WebSocket.CONNECTING);
  const ws = useRef(null);

  useEffect(() => {
    const connect = () => {
      try {
        ws.current = new WebSocket(url);

        ws.current.onopen = () => {
          console.log('WebSocket connected');
          setReadyState(WebSocket.OPEN);
        };

        ws.current.onmessage = (event) => {
          setLastMessage(event);
        };

        ws.current.onclose = () => {
          console.log('WebSocket disconnected');
          setReadyState(WebSocket.CLOSED);
          
          // Attempt to reconnect after 3 seconds
          setTimeout(connect, 3000);
        };

        ws.current.onerror = (error) => {
          console.error('WebSocket error:', error);
          setReadyState(WebSocket.CLOSED);
        };
      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
        setReadyState(WebSocket.CLOSED);
      }
    };

    connect();

    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [url]);

  const sendMessage = (message) => {
    if (ws.current && readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    }
  };

  return { lastMessage, readyState, sendMessage };
};


