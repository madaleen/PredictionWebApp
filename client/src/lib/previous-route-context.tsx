import React, { createContext, useContext, useEffect, useRef } from "react";
import { useLocation } from "@tanstack/react-router";

const PreviousRouteContext = createContext<string | null>(null);

export function PreviousRouteProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const prevRef = useRef<string | null>(null);
  const currentRef = useRef<string>(location.pathname + location.search);

  useEffect(() => {
    prevRef.current = currentRef.current;
    currentRef.current = location.pathname + location.search;
  }, [location.pathname, location.search]);

  return (
    <PreviousRouteContext.Provider value={prevRef.current}>
      {children}
    </PreviousRouteContext.Provider>
  );
}

export function usePreviousRoute() {
  return useContext(PreviousRouteContext);
}
