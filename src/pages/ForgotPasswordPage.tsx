import { FormEvent, useState } from "react";
import { Mail, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo:
      "https://swiftship-management-system.vercel.app/set-password",
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage(
      "Password reset link has been sent to your email."
    );
  }

  return (
    <div className="min-h-screen flex justify-center items-center bg-slate-50">

      <div className="bg-white shadow-xl rounded-xl w-full max-w-md p-8">

        <Link
          to="/login"
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6"
        >
          <ArrowLeft size={16}/>
          Back to Login
        </Link>

        <h1 className="text-2xl font-bold">
          Forgot Password
        </h1>

        <p className="text-slate-500 mt-2 mb-6">
          Enter your email to receive a password reset link.
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-3 mb-4">
            {message}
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
              required
              placeholder="Email address"
              className="w-full border rounded-lg pl-10 pr-4 py-3"
              value={email}
              onChange={(e)=>setEmail(e.target.value)}
            />

          </div>

          <button
            disabled={loading}
            className="w-full bg-blue-600 text-white rounded-lg py-3 hover:bg-blue-700"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>

        </form>

      </div>

    </div>
  );
}