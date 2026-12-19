import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع في النظام.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070D1F] text-slate-100 flex items-center justify-center p-4"
      >
        <div className="glass-panel rounded-2xl max-w-lg w-full p-6 border border-red-500/30 shadow-2xl">
          <div className="flex items-center gap-3 text-red-400 mb-3">
            <AlertTriangle className="w-7 h-7 shrink-0" />
            <h2 className="text-lg font-extrabold text-white">تعذر عرض هذه الشاشة</h2>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed mb-4">
            حدثت مشكلة أثناء معالجة البيانات أو الاتصال بقاعدة البيانات السحابية. يرجى إعادة تحميل الصفحة أو التحقق من صلاحيات الحساب.
          </p>
          <pre className="text-[11px] font-mono bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-slate-400 overflow-x-auto max-h-36 mb-5 text-left" dir="ltr">
            {this.state.message}
          </pre>
          <button
            type="button"
            onClick={this.handleReload}
            className="w-full py-2.5 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة تحميل النظام</span>
          </button>
        </div>
      </div>
    );
  }
}
