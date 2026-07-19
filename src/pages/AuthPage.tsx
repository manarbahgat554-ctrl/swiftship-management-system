import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';

export function AuthPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError(null);

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);

    try {
      // Login
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Get employee profile
      const { data: profile } = await supabase
        .from('app_users')
        .select('*')
        .eq('auth_id', data.user.id)
        .maybeSingle();

      if (!profile) {
        await supabase.auth.signOut();

        throw new Error(
          'This account is not assigned to the system. Please contact the administrator.'
        );
      }

      if (!profile.is_active) {
        await supabase.auth.signOut();

        throw new Error('Your account has been disabled.');
      }
      await supabase
  .from("app_users")
  .update({
    last_login: new Date().toISOString(),
    invite_pending: false,
  })
  .eq("id", profile.id);

      // Update last login
      await supabase
        .from('app_users')
        .update({
          last_login: new Date().toISOString(),
        })
        .eq('id', profile.id);

      navigate('/');
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message === 'Invalid login credentials') {
          setError('Invalid email or password.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Something went wrong.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 relative overflow-hidden">

      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-60" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-cyan-100 rounded-full blur-3xl opacity-60" />
      </div>

      <div className="relative w-full max-w-md">

        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
            <Truck size={28} className="text-white" />
          </div>

          <h1 className="text-2xl font-bold mt-4">
            SwiftShip
          </h1>

          <p className="text-slate-500 text-sm mt-1">
            Logistics Management Platform
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-7">

          <h2 className="text-xl font-semibold mb-2">
            Sign In
          </h2>

          <p className="text-sm text-slate-500 mb-6">
            Sign in using the account provided by your administrator.
          </p>

          {error && (
            <div className="flex gap-2 mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-red-700 text-sm">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="email"
                placeholder="Email address"
                className="w-full rounded-lg border bg-slate-50 pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="password"
                placeholder="Password"
                className="w-full rounded-lg border bg-slate-50 pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
  <button
    type="button"
    onClick={() => navigate("/forgot-password")}
    className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
  >
    Forgot Password?
  </button>
</div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </Button>

          </form>

        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          SwiftShip Logistics © {new Date().getFullYear()}
        </p>

      </div>
    </div>
  );
}