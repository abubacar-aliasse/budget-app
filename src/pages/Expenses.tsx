import { useEffect, useMemo, useState, type FormEvent } from "react";
import ExpenseModal from "../components/ExpenseModal";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import type { Category, Expense } from "../types";

type ExpenseForm = {
  description: string;
  amount: string;
  date: string;
  category_id: string;
};

export default function ExpensesPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ExpenseForm>({
    description: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    category_id: ""
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    load();
  }, [user]);

  async function load() {
    if (!user) return;
    setErr("");
    const [{ data: catData, error: catErr }, { data: expData, error: expErr }] = await Promise.all([
      supabase.from("categories").select("*").eq("user_id", user.id),
      supabase
        .from("expenses")
        .select("id, user_id, category_id, amount, description, expense_date, categories(name)")
        .eq("user_id", user.id)
        .order("expense_date", { ascending: false })
    ]);

    if (catErr || expErr) {
      setErr(catErr?.message || expErr?.message || "Erro ao carregar dados.");
    }

    setCategories((catData as Category[] | null) ?? []);
    setExpenses(
      ((expData as any[] | null) ?? []).map((e) => ({
        ...e,
        amount: Number(e.amount),
        date: e.expense_date ?? e.date,
        expense_date: e.expense_date ?? e.date,
        category: e.categories ? { name: e.categories.name } : undefined
      }))
    );
  }

  const total = useMemo(() => expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0), [expenses]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const value = Number(form.amount);
    if (Number.isNaN(value) || value <= 0) {
      setErr("Valor invalido.");
      return;
    }
    setLoading(true);
    const payload = {
      user_id: user.id,
      description: form.description,
      amount: value,
      expense_date: form.date,
      category_id: form.category_id || null
    };
    const query = editingId
      ? supabase.from("expenses").update(payload).eq("id", editingId).select("*").single()
      : supabase.from("expenses").insert(payload).select("*").single();

    const { data, error } = await query;
    setLoading(false);
    if (error) {
      setErr(error.message);
      return;
    }

    setForm((f) => ({ ...f, description: "", amount: "" }));
    setEditingId(null);
    const normalized: Expense = {
      ...(data as any),
      amount: Number((data as any).amount),
      date: (data as any).expense_date ?? (data as any).date,
      expense_date: (data as any).expense_date ?? (data as any).date
    };
    if (editingId) {
      setExpenses((prev) => prev.map((e) => (e.id === editingId ? normalized : e)));
    } else {
      setExpenses((prev) => [normalized, ...prev]);
    }
  }

  async function onDelete(id: string) {
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) {
      setErr(error.message);
      return;
    }
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  async function saveFromModal(payload: { description: string; amount: number; date: string; category_id: string | null }) {
    if (!user) return;
    const { date, ...rest } = payload;
    const { data, error } = await supabase
      .from("expenses")
      .insert({ ...rest, expense_date: date, user_id: user.id })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    setExpenses((prev) => [
      {
        ...(data as any),
        amount: Number((data as any).amount),
        date: (data as any).expense_date ?? (data as any).date,
        expense_date: (data as any).expense_date ?? (data as any).date
      },
      ...prev
    ]);
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">Despesas</h1>
          <p className="text-sm app-muted">Registre e edite suas despesas</p>
        </div>
        <button className="w-full sm:w-auto px-3 py-2 rounded primary-btn" onClick={() => setModalOpen(true)}>
          Adicionar rapido
        </button>
      </div>

      {err && <div className="text-red-600">{err}</div>}

      <form onSubmit={onSubmit} className="app-surface rounded-xl p-4 space-y-3">
        <h2 className="font-semibold">{editingId ? "Editar despesa" : "Nova despesa"}</h2>
        <div className="grid md:grid-cols-4 gap-3">
          <input
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            placeholder="Descricao"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            required
          />
          <input
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            type="number"
            min="0"
            step="0.01"
            placeholder="Valor"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            required
          />
          <input
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            required
          />
          <select
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            value={form.category_id}
            onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
          >
            <option value="">Sem categoria</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="submit" className="w-full sm:w-auto px-3 py-2 rounded primary-btn" disabled={loading}>
            {loading ? "Salvando..." : editingId ? "Salvar edicao" : "Adicionar"}
          </button>
          {editingId && (
            <button className="w-full sm:w-auto px-3 py-2 rounded app-outline-btn" type="button" onClick={() => setEditingId(null)}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="app-surface rounded-xl overflow-x-auto">
        <table className="min-w-[700px] w-full text-sm">
          <thead>
            <tr className="text-left border-b border-gray-100 dark:border-gray-800">
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Descricao</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Valor</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id} className="border-b border-gray-100 dark:border-gray-800">
                <td className="px-4 py-2">{e.date}</td>
                <td className="px-4 py-2">{e.description}</td>
                <td className="px-4 py-2">{e.category?.name || categories.find((c) => c.id === e.category_id)?.name || "-"}</td>
                <td className="px-4 py-2">{Number(e.amount).toFixed(2)}</td>
                <td className="px-4 py-2 space-x-2">
                  <button
                    className="text-sm px-3 py-1 rounded app-outline-btn"
                    onClick={() => {
                      setEditingId(e.id);
                      setForm({
                        description: e.description,
                        amount: String(e.amount),
                        date: e.date,
                        category_id: e.category_id || ""
                      });
                    }}
                  >
                    Editar
                  </button>
                  <button
                    className="text-sm px-3 py-1 rounded app-danger-btn"
                    onClick={() => onDelete(e.id)}
                  >
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
            {!expenses.length && (
              <tr>
                <td className="px-4 py-3 app-muted" colSpan={5}>Nenhuma despesa.</td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-100 dark:border-gray-800 font-semibold">
              <td className="px-4 py-2" colSpan={3}>Total</td>
              <td className="px-4 py-2">{total.toFixed(2)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <ExpenseModal
        open={modalOpen}
        categories={categories}
        onClose={() => setModalOpen(false)}
        onSave={saveFromModal}
      />
    </div>
  );
}

