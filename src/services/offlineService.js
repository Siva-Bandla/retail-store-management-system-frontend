let isOffline = false;
const subscribers = new Set();

export const getOfflineMode = () => isOffline;

export const setOfflineMode = (value) => {
  if (isOffline === value) return;
  isOffline = value;
  subscribers.forEach((listener) => listener(isOffline));
};

export const subscribeOffline = (listener) => {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
};
