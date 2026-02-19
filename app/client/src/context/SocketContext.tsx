import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { JobProgressEvent, JobCompletedEvent, JobFailedEvent, Job } from '../types';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  subscribeToJob: (jobId: string) => void;
  unsubscribeFromJob: (jobId: string) => void;
  onJobProgress: (callback: (event: JobProgressEvent) => void) => () => void;
  onJobCompleted: (callback: (event: JobCompletedEvent) => void) => () => void;
  onJobFailed: (callback: (event: JobFailedEvent) => void) => () => void;
  onJobCreated: (callback: (job: Job) => void) => () => void;
  onJobUpdated: (callback: (update: Partial<Job> & { jobId: string }) => void) => () => void;
}

const SocketContext = createContext<SocketContextType | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const newSocket = io('/', {
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('[Socket] Connected');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
      setConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const subscribeToJob = useCallback((jobId: string) => {
    socket?.emit('job:subscribe', jobId);
  }, [socket]);

  const unsubscribeFromJob = useCallback((jobId: string) => {
    socket?.emit('job:unsubscribe', jobId);
  }, [socket]);

  const onJobProgress = useCallback((callback: (event: JobProgressEvent) => void) => {
    socket?.on('job:progress', callback);
    return () => { socket?.off('job:progress', callback); };
  }, [socket]);

  const onJobCompleted = useCallback((callback: (event: JobCompletedEvent) => void) => {
    socket?.on('job:completed', callback);
    return () => { socket?.off('job:completed', callback); };
  }, [socket]);

  const onJobFailed = useCallback((callback: (event: JobFailedEvent) => void) => {
    socket?.on('job:failed', callback);
    return () => { socket?.off('job:failed', callback); };
  }, [socket]);

  const onJobCreated = useCallback((callback: (job: Job) => void) => {
    socket?.on('job:created', callback);
    return () => { socket?.off('job:created', callback); };
  }, [socket]);

  const onJobUpdated = useCallback((callback: (update: Partial<Job> & { jobId: string }) => void) => {
    socket?.on('job:updated', callback);
    return () => { socket?.off('job:updated', callback); };
  }, [socket]);

  return (
    <SocketContext.Provider value={{
      socket,
      connected,
      subscribeToJob,
      unsubscribeFromJob,
      onJobProgress,
      onJobCompleted,
      onJobFailed,
      onJobCreated,
      onJobUpdated,
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}
