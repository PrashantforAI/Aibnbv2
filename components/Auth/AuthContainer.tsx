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
      {/* Background Decorative Elements */}
      <div className="absolute top-[-15%] left-[-15%] w-[60%] h-[60%] bg-accent/5 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-15%] right-[-15%] w-[60%] h-[60%] bg-magic/10 blur-[120px] rounded-full"></div>
      
      <div className="w-full max-w-md z-10">
        <div className="mb-10 text-center flex flex-col items-center">
          <div className="mb-4 text-accent">
            <LogoIcon className="w-20 h-20" />
          </div>
          <h1 className="text-5xl font-bold tracking-tight text-text-primary mb-2">Ai BNB</h1>
          <p className="text-text-secondary text-sm font-medium tracking-wide">The intelligent dimension of travel</p>
        </div>

        <div className="bg-surface/80 backdrop-blur-xl border border-white/5 p-8 rounded-[32px] shadow-2xl">
          {isLogin ? (
            <LoginForm onSwitch={() => setIsLogin(false)} />
          ) : (
            <RegisterForm onSwitch={() => setIsLogin(true)} />
          )}
        </div>
        
        <div className="mt-12 text-center text-xs text-text-secondary/50 font-medium">
          By continuing, you agree to Ai BNB's 
          <a href="#" className="mx-1 text-text-secondary hover:text-text-primary transition-colors">Terms of Service</a> 
          and 
          <a href="#" className="mx-1 text-text-secondary hover:text-text-primary transition-colors">Privacy Policy</a>.
        </div>
      </div>
    </div>
  );
};

export default AuthContainer;