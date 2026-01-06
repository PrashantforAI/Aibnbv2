import React, { useState } from 'react';
// Fix: Use auth instance methods instead of modular functions
import { auth } from '../../firebase';
import { Mail, Lock, AlertCircle, ArrowRight, Loader2, ChevronLeft, CheckCircle2 } from 'lucide-react';

interface LoginFormProps {
  onSwitch: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSwitch }) => {
  const [view, setView] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // Fix: Use auth.signInWithEmailAndPassword instance method
      await auth.signInWithEmailAndPassword(email, password);
    } catch (err: any) {
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // Fix: Use auth.sendPasswordResetEmail instance method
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
            <p className="text-text-secondary text-sm mb-6">Check <span className="text-accent">{email}</span> to continue.</p>
            <button 
              onClick={() => setView('login')}
              className="text-accent text-sm font-semibold hover:opacity-80 transition-opacity"
            >
              Sign in now
            </button>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-widest mb-2 ml-1">Email Address</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-secondary group-focus-within:text-accent transition-colors">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 bg-white/[0.03] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30"
                  placeholder="name@domain.com"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-error/10 border border-error/20 flex items-start gap-3 text-error text-sm">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 group disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  Verify Account
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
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
      <h2 className="text-2xl font-bold text-text-primary mb-6">Welcome back</h2>
      
      <form onSubmit={handleLogin} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-text-secondary uppercase tracking-widest mb-2 ml-1">Email Address</label>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-secondary group-focus-within:text-accent transition-colors">
              <Mail size={18} />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full pl-10 pr-3 py-3 bg-white/[0.03] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30"
              placeholder="name@domain.com"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2 ml-1">
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-widest">Password</label>
            <button 
              type="button"
              onClick={() => { setView('forgot'); setError(null); }}
              className="text-xs font-bold text-accent hover:opacity-80 transition-opacity"
            >
              Recover Access?
            </button>
          </div>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-secondary group-focus-within:text-accent transition-colors">
              <Lock size={18} />
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full pl-10 pr-3 py-3 bg-white/[0.03] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30"
              placeholder="••••••••"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-error/10 border border-error/20 flex items-start gap-3 text-error text-sm">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 group disabled:opacity-70"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <>
              Sign In
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-center gap-2 text-sm">
        <span className="text-text-secondary">New to Ai BNB?</span>
        <button 
          onClick={onSwitch}
          className="text-accent font-bold hover:opacity-80 transition-opacity"
        >
          Explore Now
        </button>
      </div>
    </div>
  );
};

export default LoginForm;