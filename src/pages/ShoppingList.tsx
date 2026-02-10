import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import type { Category, ShoppingItem } from "../types";

type ItemForm = {
  name: string;
  quantity: string;
  price: string;
  category_id: string;
  month: string;
};

const currentMonth = new Date().toISOString().slice(0, 7);

export default function ShoppingListPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ItemForm>({
    name: "",
    quantity: "1",
    price: "",
    category_id: "",
    month: currentMonth
  });
  const [monthFilter, setMonthFilter] = useState(currentMonth);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    load();
  }, [user, monthFilter]);

  async function load() {
    if (!user) return;
    setErr("");
    const [{ data: catData }, { data: itemData, error: itemErr }] = await Promise.all([
      supabase.from("categories").select("*").eq("user_id", user.id),
      supabase
        .from("shopping_items")
        .select("*")
        .eq("user_id", user.id)
        .eq("month", monthFilter)
        .order("created_at", { ascending: false })
    ]);
    if (itemErr) setErr(itemErr.message);
    setCategories((catData as Category[] | null) ?? []);
    setItems((itemData as ShoppingItem[] | null) ?? []);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const quantity = Number(form.quantity) || 1;
    const price = form.price ? Number(form.price) : null;
    const payload = {
      name: form.name,
      quantity,
      price,
      category_id: form.category_id || null,
      month: form.month,
      user_id: user.id,
      completed: false
    };
    const { data, error } = await supabase.from("shopping_items").insert(payload).select("*").single();
    if (error) {
      setErr(error.message);
      return;
    }
    setItems((prev) => [{ ...(data as ShoppingItem), price }, ...prev]);
    setForm((f) => ({ ...f, name: "", price: "" }));
  }

  async function toggleCompleted(item: ShoppingItem) {
    const { data, error } = await supabase
      .from("shopping_items")
      .update({ completed: !item.completed })
      .eq("id", item.id)
      .select("*")
      .single();
    if (error) {
      setErr(error.message);
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === item.id ? (data as ShoppingItem) : i)));
  }

  async function remove(id: string) {
    const { error } = await supabase.from("shopping_items").delete().eq("id", id);
    if (error) {
      setErr(error.message);
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  const total = useMemo(() => {
    return items.reduce((acc, i) => acc + Number(i.price || 0) * Number(i.quantity || 1), 0);
  }, [items]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">Lista de Compras</h1>
          <p className="text-sm app-muted">Itens por mes</p>
        </div>
        <input
          type="month"
          className="w-full sm:w-auto border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
        />
      </div>

      {err && <div className="text-red-600">{err}</div>}

      <form onSubmit={onSubmit} className="app-surface rounded-xl p-4 space-y-3">
        <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-3">
          <input
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            placeholder="Item"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
          <input
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            type="number"
            min="1"
            placeholder="Quantidade"
            value={form.quantity}
            onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
          />
          <input
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            type="number"
            min="0"
            step="0.01"
            placeholder="Preco (opcional)"
            value={form.price}
            onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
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
          <input
            type="month"
            className="border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
            value={form.month}
            onChange={(e) => setForm((f) => ({ ...f, month: e.target.value }))}
          />
        </div>
        <button className="w-full sm:w-auto px-3 py-2 rounded primary-btn">Adicionar item</button>
      </form>

      <div className="app-surface rounded-xl divide-y divide-gray-100 dark:divide-gray-800">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <input
              type="checkbox"
              checked={item.completed}
              onChange={() => toggleCompleted(item)}
              className="w-4 h-4"
            />
            <div className="min-w-0 flex-1">
              <div className={item.completed ? "line-through app-muted" : ""}>{item.name}</div>
              <div className="text-xs app-muted">
                {item.quantity}x {item.price ? `- ${item.price} MZN` : ""} {item.category_id ? `- ${categories.find((c) => c.id === item.category_id)?.name || ""}` : ""}
              </div>
            </div>
            <button className="w-full sm:w-auto px-3 py-2 rounded app-danger-btn" onClick={() => remove(item.id)}>
              Remover
            </button>
          </div>
        ))}
        {!items.length && <div className="px-4 py-3 text-sm app-muted">Nenhum item.</div>}
        <div className="px-4 py-3 flex justify-between font-semibold">
          <span>Total estimado</span>
          <span>{total.toFixed(2)} MZN</span>
        </div>
      </div>
    </div>
  );
}

