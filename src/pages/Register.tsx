import { useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";

const schema = z.object({
  fullName: z.string().min(2, "Informe seu nome completo."),
  email: z.string().email("Email invalido."),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
  confirm: z.string().min(6, "Confirme a senha.")
}).refine((v) => v.password === v.confirm, { message: "Senhas nao coincidem", path: ["confirm"] });

export default function Register() {
  const nav = useNavigate();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    const parsed = schema.safeParse({ fullName, email, password, confirm });
    if (!parsed.success) return setErr(parsed.error.issues[0].message);

    try {
      await signUp(email, password, fullName);
      nav("/");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro ao criar conta.";
      setErr(msg);
    }
  }

  return (
    <div className="auth-bg flex items-center justify-center px-4 py-6 sm:p-6">
      <form onSubmit={onSubmit} className="auth-card w-full max-w-sm rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold">Criar conta</h1>
          <span className="brand-pill">Budget App</span>
        </div>
        <div className="space-y-2">
          <label className="text-sm app-muted">Nome completo</label>
          <input
            className="w-full border border-gray-200 dark:border-gray-700 bg-transparent p-2 rounded"
            placeholder="Nome completo"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm app-muted">Confirmar senha</label>
          <input
            className="w-full border border-gray-200 dark:border-gray-700 bg-transparent p-2 rounded"
            placeholder="Confirmar senha"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <button className="w-full primary-btn rounded p-2">Criar</button>
        <div className="text-sm app-muted">
          Ja tem conta? <Link className="underline" to="/login">Entrar</Link>
        </div>
      </form>
    </div>
  );
}

