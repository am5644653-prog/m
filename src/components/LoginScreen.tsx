import type { User } from 'firebase/auth';
import { AlertCircle, Copy, LogIn, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SchutzLogo } from './SchutzLogo';

interface LoginScreenProps {
  connectionState: 'checking' | 'connected' | 'offline';
  signingIn: boolean;
  authError: string | null;
  pendingUser: User | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onCopyUid: (text: string) => void;
}

export function LoginScreen({
  connectionState,
  signingIn,
  authError,
  pendingUser,
  onGoogleSignIn,
  onSignOut,
  onCopyUid,
}: LoginScreenProps) {
  return (
    <section className="no-print min-h-screen flex items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-[#070D1F] to-black">
      <div className="glass-panel rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-700/80 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-teal-400 to-amber-500" />

        <div className="text-center mb-6">
          <div className="w-24 h-24 mx-auto mb-3 rounded-2xl bg-white border border-sky-400/40 flex items-center justify-center shadow-lg p-1.5 overflow-hidden">
            <SchutzLogo />
          </div>
          <h1 className="text-2xl font-black tracking-wide text-white">SCHUTZ SECURITY M D T</h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            النظام المتكامل لإدارة الأمن والحركة - مدرسة شودس الأمريكية
          </p>

          <div className="mt-3 flex items-center justify-center gap-2 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionState === 'connected'
                  ? 'bg-teal-400'
                  : connectionState === 'offline'
                    ? 'bg-red-400'
                    : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span
              className={
                connectionState === 'connected'
                  ? 'text-teal-300'
                  : connectionState === 'offline'
                    ? 'text-red-300'
                    : 'text-amber-200'
              }
            >
              {connectionState === 'connected'
                ? 'متصل بالسحابة المشتركة'
                : connectionState === 'offline'
                  ? 'تعذر الاتصال بالسحابة — تحقق من الإنترنت'
                  : 'جاري الاتصال بالسحابة المشتركة...'}
            </span>
          </div>
        </div>

        {pendingUser ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-100 text-sm space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span>الحساب بانتظار اعتماد مدير الأمن</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                تم التحقق من حسابك بنجاح، ولكن لم يتم تفعيل صلاحيات البوابة له بعد. يرجى إرسال المعرف التالي إلى مدير الأمن لإضافتك ضمن فريق العمل المعتمد:
              </p>
              <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-700 rounded-xl p-2.5">
                <code className="text-[11px] font-mono text-teal-300 flex-1 truncate text-left" dir="ltr">
                  {pendingUser.uid}
                </code>
                <button
                  type="button"
                  onClick={() => onCopyUid(pendingUser.uid)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="نسخ المعرف"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-400">البريد: {pendingUser.email}</p>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج واستخدام حساب آخر</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-2">
              <div className="flex items-center gap-2 text-teal-300 font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>دخول آمن ومشفر عبر السحابة</span>
              </div>
              <p>
                يتم تسجيل الدخول بحساب Google المعتمد لفريق الأمن لضمان حماية السجلات والمزامنة الفورية بين جميع البوابات والأجهزة.
              </p>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={onGoogleSignIn}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 disabled:opacity-60 text-slate-950 font-extrabold text-sm shadow-lg shadow-teal-500/20 transition flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'جاري التحقق من الحساب...' : 'تسجيل الدخول بحساب Google'}</span>
            </button>

            <div className="pt-4 border-t border-slate-800/80 text-center space-y-1.5">
              <p className="text-xs text-slate-400">بوابات الحرم الدراسي المربوطة بالسحابة</p>
              <p className="text-[11px] text-slate-500">
                البوابة الرئيسية · بوابة المشاة · بوابة السيارات · بوابة الباصات
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
