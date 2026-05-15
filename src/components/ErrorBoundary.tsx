import { useRouteError, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";

export function ErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface-base text-content-main flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-2xl flex items-center justify-center mb-6">
        <AlertCircle size={32} />
      </div>
      <h1 className="text-3xl font-bold mb-4">Something went wrong</h1>
      <p className="text-content-subtle mb-8 max-w-md">
        {(error as Error)?.message || "We encountered an unexpected error. Please try again."}
      </p>
      <button 
        onClick={() => {
          navigate("/");
          window.location.reload();
        }}
        className="bg-violet-600 hover:bg-violet-500 text-content-main font-bold py-3 px-8 rounded-full shadow-lg transition-colors"
      >
        Go to Home
      </button>
    </div>
  );
}
