import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getOfflineMode, subscribeOffline, setOfflineMode } from "../services/offlineService";

const OfflineContext = createContext({
  isOffline: false,
  retryConnection: async () => {},
  setOfflineMode: () => {}
});

export const OfflineProvider = ({ children }) => {
  const [isOffline, setIsOffline] = useState(getOfflineMode());

  useEffect(() => {
    const unsubscribe = subscribeOffline(setIsOffline);
    return unsubscribe;
  }, []);

  const retryConnection = useCallback(async () => {
    try {
      const response = await fetch("http://localhost:8080/retail-store/products", {
        method: "GET",
        cache: "no-store",
      });

      if (response.ok) {
        setOfflineMode(false);
        return true;
      }

      setOfflineMode(true);
      return false;
    } catch (error) {
      setOfflineMode(true);
      return false;
    }
  }, []);

  return (
    <OfflineContext.Provider value={{ isOffline, retryConnection, setOfflineMode }}>
      {children}
    </OfflineContext.Provider>
  );
};

export const useOffline = () => {
  const context = useContext(OfflineContext);
  if (!context) {
    throw new Error("useOffline must be used within OfflineProvider");
  }
  return context;
};
