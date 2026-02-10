import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import type { Budget } from "../types";

type BudgetForm = {
  start_date: string;
  end_date: string;
  initial_amount: string;
};

export default function BudgetPage() {
  const { user } = useAuth();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [form, setForm] = useState<BudgetForm>({ start_date: "", end_date: "", initial_amount: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadBudget();
  }, [user]);

  async function loadBudget() {
    if (!user) return;
    setErr("");
    const { data, error } = await supabase
      .from("budgets")
      .select("*")
      .eq("user_id", user.id)
      .order("start_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      setErr(error.message);
      return;
    }

    if (data) {
      const b = data as Budget;
      setBudget(b);
      setForm({
        start_date: b.start_date,
        end_date: b.end_date,
        initial_amount: String(b.initial_amount)
      });
      const today = new Date().toISOString().slice(0, 10);
      if (b.end_date < today && b.current_amount !== b.initial_amount) {
        await supabase
          .from("budgets")
          .update({ current_amount: b.initial_amount })
          .eq("id", b.id);
      }
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErr("");
    const value = Number(form.initial_amount);
    if (Number.isNaN(value) || value <= 0) {
      setErr("Valor inicial invalido.");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("budgets")
      .insert({
        user_id: user.id,
        start_date: form.start_date,
        end_date: form.end_date,
        initial_amount: value,
        current_amount: value
      })
      .select("*")
      .single();
    setLoading(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setBudget(data as Budget);
  }

  async function resetCurrent() {
    if (!budget) return;
    const { data, error } = await supabase
      .from("budgets")
      .update({ current_amount: budget.initial_amount })
      .eq("id", budget.id)
      .select("*")
      .single();
    if (error) {
      setErr(error.message);
      return;
    }
    setBudget(data as Budget);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">orcamento</h1>
        <p className="text-sm app-muted">Gerencie o orcamento ativo</p>
      </div>

      {err && <div className="text-red-600">{err}</div>}

      {budget && (
        <div className="app-surface rounded-xl p-4 space-y-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm app-muted">Orcamento atual</div>
              <div className="text-lg font-semibold">{budget.initial_amount} MZN</div>
              <div className="text-xs app-muted">
                {budget.start_date} a {budget.end_date}
              </div>
            </div>
            <button className="w-full sm:w-auto px-3 py-2 rounded app-outline-btn" onClick={resetCurrent}>
              Resetar saldo
            </button>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} className="app-surface rounded-xl p-4 space-y-3">
        <h2 className="font-semibold">Criar novo orcamento</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm mb-1">Inicio</label>
            <input
              type="date"
              className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
              value={form.start_date}
              onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Fim</label>
            <input
              type="date"
              className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
              value={form.end_date}
              onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Valor inicial</label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
              value={form.initial_amount}
              onChange={(e) => setForm((f) => ({ ...f, initial_amount: e.target.value }))}
              required
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto px-3 py-2 rounded primary-btn"
          disabled={loading}
        >
          {loading ? "Criando..." : "Criar orcamento"}
        </button>
      </form>
    </div>
  );
}

