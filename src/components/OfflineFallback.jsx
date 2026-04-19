import { useOffline } from "../context/OfflineContext";
import "./OfflineFallback.css";

function OfflineFallback({ message, onRetry }) {
  const { retryConnection } = useOffline();

  const handleRetry = async () => {
    if (onRetry) {
      await onRetry();
      return;
    }

    const isBackOnline = await retryConnection();
    if (isBackOnline) {
      window.location.reload();
    }
  };

  return (
    <div className="offline-fallback">
      <div className="offline-card">
        <div className="offline-icon">🔌</div>
        <h2>Backend Unplugged</h2>
        <p>{message || "Unable to reach the backend server. Please check your connection."}</p>
        <button onClick={handleRetry}>Retry Connection</button>
      </div>
    </div>
  );
}

export default OfflineFallback;
