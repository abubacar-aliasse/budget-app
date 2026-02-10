import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import type { Budget, Category, Expense } from "../types";

type GroupRow = { label: string; value: number };

export default function Dashboard() {
  const { user } = useAuth();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      if (!user) return;
      setLoading(true);
      setErr("");
      const [{ data: bData, error: bErr }, { data: catData, error: cErr }] = await Promise.all([
        supabase
          .from("budgets")
          .select("*")
          .eq("user_id", user.id)
          .order("start_date", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("categories")
          .select("*")
          .eq("user_id", user.id)
      ]);

      if (bErr || cErr) {
        setErr(bErr?.message || cErr?.message || "Erro ao carregar dados.");
        setLoading(false);
        return;
      }

      setBudget((bData as Budget | null) ?? null);
      setCategories((catData as Category[] | null) ?? []);

      if (!bData) {
        setExpenses([]);
        setLoading(false);
        return;
      }

      const { data: expData, error: eErr } = await supabase
        .from("expenses")
        .select("*, categories(*)")
        .eq("user_id", user.id)
        .gte("expense_date", bData.start_date)
        .lte("expense_date", bData.end_date);

      if (eErr) setErr(eErr.message);
      setExpenses(
        ((expData as any[] | null) ?? []).map((e) => ({
          ...e,
          amount: Number(e.amount),
          date: e.expense_date ?? e.date,
          expense_date: e.expense_date ?? e.date
        }))
      );
      setLoading(false);
    }

    load();
  }, [user]);

  const totalSpent = useMemo(() => expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0), [expenses]);
  const remaining = budget ? budget.initial_amount - totalSpent : 0;

  const monthly = useMemo<GroupRow[]>(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      const month = e.date.slice(0, 7);
      map.set(month, (map.get(month) || 0) + Number(e.amount || 0));
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => (a > b ? -1 : 1))
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));
  }, [expenses]);

  const topCategories = useMemo<GroupRow[]>(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      const label = categories.find((c) => c.id === e.category_id)?.name || "Sem categoria";
      map.set(label, (map.get(label) || 0) + Number(e.amount || 0));
    });
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [expenses, categories]);

  const topDescriptions = useMemo<GroupRow[]>(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      map.set(e.description, (map.get(e.description) || 0) + Number(e.amount || 0));
    });
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [expenses]);

  function fmtMoney(v: number) {
    return new Intl.NumberFormat("pt-MZ", { style: "currency", currency: "MZN", maximumFractionDigits: 2 }).format(v);
  }

  function fmtDate(d: string) {
    return new Date(d).toLocaleDateString("pt-PT");
  }

  function exportPdf() {
    if (!budget) return;
    const doc = new jsPDF();
    const docAny = doc as any;
    doc.text("Relatorio Financeiro", 14, 16);
    doc.setFontSize(10);
    doc.text(`Periodo: ${fmtDate(budget.start_date)} a ${fmtDate(budget.end_date)}`, 14, 24);
    doc.text(`Orcamento: ${fmtMoney(budget.initial_amount)}`, 14, 30);
    doc.text(`Gasto: ${fmtMoney(totalSpent)}`, 14, 36);
    doc.text(`Restante: ${fmtMoney(remaining)}`, 14, 42);

    if (monthly.length) {
      autoTable(doc, {
        startY: 50,
        head: [["Mes", "Gasto"]],
        body: monthly.map((m) => [m.label, fmtMoney(m.value)])
      });
    }
    if (topCategories.length) {
      autoTable(doc, {
        startY: docAny.lastAutoTable ? docAny.lastAutoTable.finalY + 10 : 50,
        head: [["Top categorias", "Total"]],
        body: topCategories.map((c) => [c.label, fmtMoney(c.value)])
      });
    }
    if (topDescriptions.length) {
      autoTable(doc, {
        startY: docAny.lastAutoTable ? docAny.lastAutoTable.finalY + 10 : 50,
        head: [["Top despesas", "Total"]],
        body: topDescriptions.map((d) => [d.label, fmtMoney(d.value)])
      });
    }

    doc.save("relatorio.pdf");
  }

  if (loading) {
    return <div className="p-6">Carregando...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">Dashboard</h1>
          <p className="text-sm app-muted">Visao geral do ultimo orcamento</p>
        </div>
        {budget && (
          <button
            className="w-full sm:w-auto px-3 py-2 rounded primary-btn"
            onClick={exportPdf}
          >
            Exportar PDF
          </button>
        )}
      </div>

      {err && <div className="text-red-600">{err}</div>}

      {!budget ? (
        <div className="app-surface rounded-xl p-4">
          <p>Nenhum orcamento encontrado. Crie um orcamento para comecar.</p>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-3 gap-3">
            <Card title="Orcamento" subtitle={`${fmtDate(budget.start_date)} a ${fmtDate(budget.end_date)}`}>
              <div className="text-2xl font-semibold">{fmtMoney(budget.initial_amount)}</div>
            </Card>
            <Card title="Gasto">
              <div className="text-2xl font-semibold text-red-600">{fmtMoney(totalSpent)}</div>
            </Card>
            <Card title="Restante">
              <div className="text-2xl font-semibold text-green-600">{fmtMoney(remaining)}</div>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <Card title="Gastos por mes">
              <SimpleTable rows={monthly} />
            </Card>
            <Card title="Top categorias">
              <SimpleTable rows={topCategories} />
            </Card>
          </div>

          <Card title="Top despesas">
            <SimpleTable rows={topDescriptions} />
          </Card>
        </>
      )}
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="app-surface rounded-xl p-4 space-y-2">
      <div className="text-sm app-muted">{title}</div>
      {subtitle && <div className="text-xs app-muted">{subtitle}</div>}
      {children}
    </div>
  );
}

function SimpleTable({ rows }: { rows: GroupRow[] }) {
  if (!rows.length) return <div className="text-sm app-muted">Sem dados.</div>;
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between text-sm">
          <span>{r.label}</span>
          <span>{new Intl.NumberFormat("pt-MZ", { style: "currency", currency: "MZN" }).format(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

