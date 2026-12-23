import { useSyncExternalStore } from "react";

const subscribe = (cb) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};
// Assume online on the server and the first client paint (navigator.onLine is
// unreliable until mount); the offline event corrects it immediately.
export const useOnline = () =>
  useSyncExternalStore(subscribe, () => navigator.onLine !== false, () => true);
