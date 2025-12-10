import React, { createContext, useContext, ReactNode } from 'react';
import { useEvents as useEventsHook } from '../hooks/useApi';

type EventsContextValue = ReturnType<typeof useEventsHook>;

const EventsContext = createContext<EventsContextValue | null>(null);

export const EventsProvider = ({ children }: { children: ReactNode }) => {
  const events = useEventsHook();
  return <EventsContext.Provider value={events}>{children}</EventsContext.Provider>;
};

export const useEventsContext = () => {
  const ctx = useContext(EventsContext);
  if (!ctx) throw new Error('useEventsContext must be used within EventsProvider');
  return ctx;
};
