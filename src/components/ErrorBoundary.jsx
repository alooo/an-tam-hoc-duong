import React from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị không mong muốn.',
    };
  }

  componentDidCatch(error, info) {
    console.error('[An Tâm Học Đường] ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-6 max-w-lg rounded-2xl border border-red-200 bg-red-50/90 p-5 text-center shadow-sm dark:border-red-900 dark:bg-red-950/40">
          <AlertTriangle
            className="mx-auto h-8 w-8 text-red-600 dark:text-red-400"
            aria-hidden="true"
          />
          <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100">
            Rất tiếc, đã xảy ra sự cố hiển thị
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sage-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-sage-700 dark:bg-sage-500 dark:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại Trang chủ
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
