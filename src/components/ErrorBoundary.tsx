import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Προέκυψε ένα απρόσμενο σφάλμα.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] p-6">
          <div className="max-w-md rounded-2xl border border-[#d9e0ee] bg-white p-6 text-center shadow-lg">
            <h1 className="mb-2 text-xl font-black text-[#1d2940]">
              Κάτι πήγε στραβά
            </h1>
            <p className="mb-4 text-sm font-semibold text-[#5a6882]">
              Παρουσιάστηκε ένα σφάλμα κατά τη λειτουργία της εφαρμογής. Δοκιμάστε να ανανεώσετε τη σελίδα.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] rounded-xl bg-[#4263eb] px-5 py-2 font-black text-white transition hover:bg-[#364fc7]"
            >
              Ανανέωση σελίδας
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
