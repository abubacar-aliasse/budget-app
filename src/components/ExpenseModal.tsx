import { useEffect, useState, type FormEvent } from "react";
import type { Category } from "../types";

type ExpenseForm = {
  description: string;
  amount: string;
  date: string;
  category_id: string;
};

type Props = {
  open: boolean;
  categories: Category[];
  onClose(): void;
  onSave(payload: { description: string; amount: number; date: string; category_id: string | null }): Promise<void>;
};

const initialState = (): ExpenseForm => ({
  description: "",
  amount: "",
  date: new Date().toISOString().slice(0, 10),
  category_id: ""
});

export default function ExpenseModal({ open, categories, onClose, onSave }: Props) {
  const [form, setForm] = useState<ExpenseForm>(initialState);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initialState());
      setErr("");
    }
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.description || !form.amount) {
      setErr("Preencha descricao e valor.");
      return;
    }
    const amount = Number(form.amount);
    if (Number.isNaN(amount) || amount <= 0) {
      setErr("Valor invalido.");
      return;
    }
    setLoading(true);
    setErr("");
    try {
      await onSave({
        description: form.description,
        amount,
        date: form.date,
        category_id: form.category_id || null
      });
      onClose();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro ao salvar.";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/40 flex items-end sm:items-center justify-center px-4 py-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md max-h-[90svh] overflow-y-auto app-surface rounded-xl p-4 sm:p-6 space-y-3">
        <h2 className="text-lg font-semibold">Nova despesa</h2>
        <input
          className="w-full border border-gray-200 dark:border-gray-700 bg-transparent rounded px-3 py-2"
          placeholder="Descricao"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        />
        <input
          className="w-full border border-gray-200 dark:border-gray-700 bg-transparent rounded px-3 py-2"
          placeholder="Valor"
          type="number"
          min="0"
          step="0.01"
          value={form.amount}
          onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
        />
        <input
          className="w-full border border-gray-200 dark:border-gray-700 bg-transparent rounded px-3 py-2"
          type="date"
          value={form.date}
          onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
        />
        <select
          className="w-full border border-gray-200 dark:border-gray-700 bg-transparent rounded px-3 py-2"
          value={form.category_id}
          onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
        >
          <option value="">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {err && <div className="text-sm text-red-600">{err}</div>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="w-full sm:w-auto px-3 py-2 rounded app-outline-btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="w-full sm:w-auto px-3 py-2 rounded primary-btn" disabled={loading}>
            {loading ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>
    </div>
  );
}

