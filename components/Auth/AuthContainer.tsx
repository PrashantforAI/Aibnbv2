import React, { useState } from 'react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

const LogoIcon = ({ className = "w-16 h-16" }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    className={className} 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="1.2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V11z" />
    <path d="M12 17.5c-1.8 0-3.2-1.4-3.2-3.2 0-2.5 3.2-6.3 3.2-6.3s3.2 3.8 3.2 6.3c0 1.8-1.4 3.2-3.2 3.2z" />
  </svg>
);

const AuthContainer: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);

  return (
    <div className="relative flex items-center justify-center min-h-screen px-4 overflow-hidden bg-background">
      {/* Immersive Background Decorative Elements */}
      <div className="absolute top-[-20%] left-[-15%] w-[70%] h-[70%] bg-accent/10 blur-[150px] rounded-full animate-pulse duration-[10s]"></div>
      <div className="absolute bottom-[-20%] right-[-15%] w-[70%] h-[70%] bg-magic/15 blur-[150px] rounded-full animate-pulse duration-[8s] delay-700"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,transparent_0%,rgba(18,18,18,0.4)_100%)]"></div>
      
      <div className="w-full max-w-md z-10">
        <div className="mb-12 text-center flex flex-col items-center animate-in fade-in slide-in-from-top-4 duration-1000">
          <div className="mb-6 text-accent relative group">
            <div className="absolute inset-0 bg-accent/20 blur-xl rounded-full scale-150 group-hover:bg-accent/40 transition-all duration-700"></div>
            <LogoIcon className="w-20 h-20 relative z-10 group-hover:scale-105 transition-transform duration-500" />
          </div>
          <h1 className="text-6xl font-black tracking-tighter text-text-primary mb-2 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">Ai BNB</h1>
          <p className="text-text-secondary/60 text-[10px] font-black uppercase tracking-[0.4em]">The intelligent dimension of travel</p>
        </div>

        <div className="bg-surface/60 backdrop-blur-3xl border border-white/10 p-12 rounded-[56px] shadow-[0_50px_100px_rgba(0,0,0,0.5)] animate-in zoom-in-95 duration-700 relative">
          {/* Subtle Glow inside the card */}
          <div className="absolute top-0 right-10 w-20 h-20 bg-accent/10 blur-3xl rounded-full"></div>
          
          {isLogin ? (
            <LoginForm onSwitch={() => setIsLogin(false)} />
          ) : (
            <RegisterForm onSwitch={() => setIsLogin(true)} />
          )}
        </div>
        
        <div className="mt-12 text-center text-[10px] text-text-secondary/40 font-black uppercase tracking-[0.3em] animate-in fade-in duration-1000 delay-500">
          By continuing, you agree to Ai BNB's 
          <a href="#" className="mx-1 text-text-secondary/60 hover:text-text-primary transition-colors underline underline-offset-4 decoration-white/10">Terms</a> 
          & 
          <a href="#" className="mx-1 text-text-secondary/60 hover:text-text-primary transition-colors underline underline-offset-4 decoration-white/10">Privacy</a>.
        </div>
      </div>
    </div>
  );
};

export default AuthContainer;