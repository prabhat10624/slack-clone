import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Hash, Eye, EyeOff, Loader2 } from 'lucide-react';

const AuthPage = ({ workspaceName = 'lead-chatapp' }) => {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        if (!name.trim()) { setError('Name is required'); setLoading(false); return; }
        await register(name, email, password);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center">
      <div className="w-full max-w-[400px] px-6">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#611f69] rounded-lg flex items-center justify-center">
              <Hash size={22} className="text-white" strokeWidth={3} />
            </div>
            <span className="text-[28px] font-[900] text-gray-900 tracking-tight">{workspaceName}</span>
          </div>
        </div>

        <h1 className="text-[28px] font-bold text-center text-gray-900 mb-2">
          {isLogin ? `Sign in to ${workspaceName}` : `Join ${workspaceName}`}
        </h1>
        <p className="text-center text-gray-500 text-[15px] mb-8">
          {isLogin ? 'Enter your credentials to continue' : 'Create your account to get started'}
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-[14px]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full h-[44px] px-3 border border-gray-300 rounded-md text-[15px] outline-none focus:border-[#611f69] focus:ring-1 focus:ring-[#611f69] transition-colors"
              />
            </div>
          )}
          <div>
            <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@work-email.com"
              required
              className="w-full h-[44px] px-3 border border-gray-300 rounded-md text-[15px] outline-none focus:border-[#611f69] focus:ring-1 focus:ring-[#611f69] transition-colors"
            />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                required
                minLength={4}
                className="w-full h-[44px] px-3 pr-10 border border-gray-300 rounded-md text-[15px] outline-none focus:border-[#611f69] focus:ring-1 focus:ring-[#611f69] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-[44px] bg-[#611f69] hover:bg-[#4a154b] text-white font-bold rounded-md text-[15px] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 size={18} className="animate-spin" />}
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <span className="text-[14px] text-gray-500">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
          </span>
          <button
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            className="text-[14px] text-[#1264A3] font-bold hover:underline"
          >
            {isLogin ? 'Create one' : 'Sign in'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
