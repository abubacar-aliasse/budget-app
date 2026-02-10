import { useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export default function Login() {
  const nav = useNavigate();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) return setErr("Email ou senha invalidos.");

    try {
      await signIn(email, password);
      nav("/");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro ao entrar.";
      setErr(msg);
    }
  }

  return (
    <div className="auth-bg flex items-center justify-center px-4 py-6 sm:p-6">
      <form onSubmit={onSubmit} className="auth-card w-full max-w-sm rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold">Entrar</h1>
          <span className="brand-pill">Budget App</span>
        </div>
        <div className="space-y-2">
          <label className="text-sm app-muted">Email</label>
          <input
            className="w-full border border-gray-200 dark:border-gray-700 bg-transparent p-2 rounded"
            type="email"
            placeholder="Email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm app-muted">Senha</label>
          <input
            className="w-full border border-gray-200 dark:border-gray-700 bg-transparent p-2 rounded"
            placeholder="Senha"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <button className="w-full primary-btn rounded p-2">Login</button>
        <div className="text-sm app-muted">
          Nao tem conta? <Link className="underline" to="/register">Criar conta</Link>
        </div>
      </form>
    </div>
  );
}

