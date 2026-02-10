import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import type { Category } from "../types";

export default function CategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    load();
  }, [user]);

  async function load() {
    if (!user) return;
    setErr("");
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (error) setErr(error.message);
    setCategories((data as Category[] | null) ?? []);
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    const { error } = await supabase
      .from("categories")
      .insert({ name: newName.trim(), user_id: user.id });
    if (error) {
      setErr(error.message);
      return;
    }
    setNewName("");
    load();
  }

  async function onUpdate(id: string) {
    if (!editingName.trim()) return;
    const { error } = await supabase
      .from("categories")
      .update({ name: editingName.trim() })
      .eq("id", id);
    if (error) {
      setErr(error.message);
      return;
    }
    setEditingId(null);
    setEditingName("");
    load();
  }

  async function onDelete(id: string) {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      setErr(error.message);
      return;
    }
    load();
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Categorias</h1>
        <p className="text-sm app-muted">Organize suas categorias de despesa</p>
      </div>
      {err && <div className="text-red-600">{err}</div>}

      <form onSubmit={onCreate} className="flex flex-col gap-2 sm:flex-row app-surface rounded-xl p-4">
        <input
          className="flex-1 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
          placeholder="Nova categoria"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button className="w-full sm:w-auto px-3 py-2 rounded primary-btn">Adicionar</button>
      </form>

      <div className="app-surface rounded-xl divide-y divide-gray-100 dark:divide-gray-800">
        {categories.map((c) => (
          <div key={c.id} className="flex flex-col items-stretch gap-2 px-4 py-3 sm:flex-row sm:items-center">
            {editingId === c.id ? (
              <>
                <input
                  className="flex-1 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                />
                <button className="w-full sm:w-auto px-3 py-2 rounded primary-btn" onClick={() => onUpdate(c.id)}>
                  Salvar
                </button>
                <button className="w-full sm:w-auto px-3 py-2 rounded app-outline-btn" onClick={() => setEditingId(null)}>
                  Cancelar
                </button>
              </>
            ) : (
              <>
                <div className="flex-1">{c.name}</div>
                <button
                  className="w-full sm:w-auto px-3 py-2 rounded app-outline-btn"
                  onClick={() => {
                    setEditingId(c.id);
                    setEditingName(c.name);
                  }}
                >
                  Editar
                </button>
                <button className="w-full sm:w-auto px-3 py-2 rounded app-danger-btn" onClick={() => onDelete(c.id)}>
                  Excluir
                </button>
              </>
            )}
          </div>
        ))}
        {!categories.length && <div className="px-4 py-3 text-sm app-muted">Nenhuma categoria.</div>}
      </div>
    </div>
  );
}

