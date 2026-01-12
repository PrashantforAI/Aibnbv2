import React, { useState } from 'react';
import { auth, googleProvider } from '../../firebase';
import { Mail, Lock, AlertCircle, ArrowRight, Loader2, ChevronLeft, CheckCircle2 } from 'lucide-react';

interface LoginFormProps {
  onSwitch: () => void;
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 12-4.53z" fill="#EA4335"/>
  </svg>
);

const LoginForm: React.FC<LoginFormProps> = ({ onSwitch }) => {
  const [view, setView] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await auth.signInWithEmailAndPassword(email, password);
    } catch (err: any) {
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      await auth.signInWithPopup(googleProvider);
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await auth.sendPasswordResetEmail(email);
      setResetSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  if (view === 'forgot') {
    return (
      <div className="animate-in fade-in slide-in-from-left-4 duration-500">
        <button 
          onClick={() => { setView('login'); setResetSent(false); setError(null); }}
          className="flex items-center gap-1 text-text-secondary hover:text-text-primary transition-colors text-sm mb-6 group"
        >
          <ChevronLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
          Back to login
        </button>

        <h2 className="text-2xl font-bold text-text-primary mb-2">Reset Password</h2>
        <p className="text-text-secondary text-sm mb-8">We'll send a secure link to your registered email.</p>

        {resetSent ? (
          <div className="p-6 rounded-2xl bg-success/10 border border-success/20 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="text-success" size={24} />
            </div>
            <h3 className="text-text-primary font-semibold mb-2">Link Sent</h3>
            <p className="text-text-secondary text-sm mb-6">Check <span className="text-accent font-black">{email}</span> to continue.</p>
            <button 
              onClick={() => setView('login')}
              className="text-accent text-sm font-black hover:opacity-80 transition-opacity"
            >
              Sign in now
            </button>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-6">
            <div>
              <label className="block text-[10px] font-black text-text-secondary uppercase tracking-[0.2em] mb-2 ml-1">Email Address</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-secondary group-focus-within:text-accent transition-colors">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-12 pr-4 py-4 bg-white/[0.03] border border-white/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30 text-sm font-medium"
                  placeholder="name@domain.com"
                />
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-error/10 border border-error/20 flex items-start gap-3 text-error text-sm">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-4 px-4 rounded-2xl flex items-center justify-center gap-2 group disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  <span className="uppercase tracking-widest text-xs font-black">Verify Account</span>
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-3xl font-black text-text-primary mb-2 tracking-tight">Welcome back</h2>
      <p className="text-text-secondary text-sm mb-8 font-medium">Re-sync your digital matrix stay.</p>
      
      <div className="space-y-4 mb-10">
        <button
          onClick={handleGoogleSignIn}
          disabled={googleLoading || loading}
          className="w-full py-4 px-4 bg-white/[0.04] border border-white/10 rounded-2xl flex items-center justify-center gap-3 hover:bg-white/10 transition-all text-sm font-bold text-text-primary disabled:opacity-50 group"
        >
          {googleLoading ? (
            <Loader2 className="animate-spin text-accent" size={18} />
          ) : (
            <>
              <GoogleIcon />
              <span className="group-hover:translate-x-0.5 transition-transform">Continue with Google</span>
            </>
          )}
        </button>
        
        <div className="flex items-center gap-4 text-[9px] font-black text-text-secondary/20 uppercase tracking-[0.3em] py-2">
          <div className="flex-1 h-px bg-white/5"></div>
          <span>Secure Email Auth</span>
          <div className="flex-1 h-px bg-white/5"></div>
        </div>
      </div>

      <form onSubmit={handleLogin} className="space-y-6">
        <div>
          <label className="block text-[10px] font-black text-text-secondary uppercase tracking-[0.2em] mb-2 ml-1">Email Address</label>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-secondary group-focus-within:text-accent transition-colors">
              <Mail size={18} />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full pl-12 pr-4 py-4 bg-white/[0.03] border border-white/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30 text-sm font-medium"
              placeholder="name@domain.com"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2 ml-1">
            <label className="block text-[10px] font-black text-text-secondary uppercase tracking-[0.2em]">Password</label>
            <button 
              type="button"
              onClick={() => { setView('forgot'); setError(null); }}
              className="text-[10px] font-black text-accent hover:opacity-80 transition-opacity uppercase tracking-widest"
            >
              Forgot?
            </button>
          </div>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-secondary group-focus-within:text-accent transition-colors">
              <Lock size={18} />
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full pl-12 pr-4 py-4 bg-white/[0.03] border border-white/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30 text-sm font-medium"
              placeholder="••••••••"
            />
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-error/10 border border-error/20 flex items-start gap-3 text-error text-sm">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="btn-primary w-full py-4 px-4 rounded-2xl flex items-center justify-center gap-2 group disabled:opacity-70"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <>
              <span className="uppercase tracking-widest text-xs font-black">Sign In</span>
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      <div className="mt-10 pt-8 border-t border-white/5 flex flex-col items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-text-secondary font-medium">New to Ai BNB?</span>
          <button 
            onClick={onSwitch}
            className="text-accent font-black hover:opacity-80 transition-opacity uppercase text-[11px] tracking-widest"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;