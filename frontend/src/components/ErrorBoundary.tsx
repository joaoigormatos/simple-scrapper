import './ErrorBoundary.css';

interface ErrorBoundaryProps {
  error: any;
  onRetry?: () => void;
}

export default function ErrorBoundary({ error, onRetry }: ErrorBoundaryProps) {
  const errorMessage =
    error?.response?.data?.message ||
    error?.message ||
    'An unexpected error occurred';

  return (
    <div className="error-container">
      <div className="error-icon">⚠️</div>
      <h2>Error</h2>
      <p className="error-message">{errorMessage}</p>
      {onRetry && (
        <button className="retry-button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
