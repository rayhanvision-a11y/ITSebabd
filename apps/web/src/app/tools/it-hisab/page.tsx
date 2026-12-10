"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

interface Entry {
  id: string;
  title: string;
  amount: number;
  type: "income" | "expense";
  date: string;
}

export default function ItHisabPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">("income");

  useEffect(() => {
    const id = setTimeout(() => {
      const saved = localStorage.getItem("revus_hisab_entries");
      if (saved) setEntries(JSON.parse(saved));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const saveEntries = (next: Entry[]) => {
    setEntries(next);
    localStorage.setItem("revus_hisab_entries", JSON.stringify(next));
  };

  const addEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !num) return;
    const next: Entry[] = [
      {
        id: Date.now().toString(),
        title: title.trim(),
        amount: num,
        type,
        date: new Date().toLocaleDateString("en-GB"),
      },
      ...entries,
    ];
    saveEntries(next);
    setTitle("");
    setAmount("");
  };

  const totalIncome = entries
    .filter((e) => e.type === "income")
    .reduce((a, b) => a + b.amount, 0);
  const totalExpense = entries
    .filter((e) => e.type === "expense")
    .reduce((a, b) => a + b.amount, 0);

  return (
    <ToolShell
      title="IT Hisab (দৈনিক আয়-ব্যয়)"
      bnSubtitle="দোকানের প্রতিদিনের আয় ও খরচের হিসাব রাখুন"
      badge="Free • Auto Saved"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-xs font-semibold text-emerald-700">মোট আয়</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-900">
              ৳{totalIncome}
            </p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
            <p className="text-xs font-semibold text-rose-700">মোট ব্যয়</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-900">
              ৳{totalExpense}
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
            <p className="text-xs font-semibold text-indigo-700">নিট ব্যালেন্স</p>
            <p className="mt-1 text-2xl font-extrabold text-indigo-900">
              ৳{totalIncome - totalExpense}
            </p>
          </div>
        </div>

        <form
          onSubmit={addEntry}
          className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="কাজের বিবরণ (যেমন: ফটো প্রিন্ট / কাগজ ক্রয়)"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="টাকা"
            className="w-32 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "income" | "expense")}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="income">আয় (+)</option>
            <option value="expense">ব্যয় (-)</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" /> যুক্ত করুন
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {entries.length === 0 ? (
            <p className="text-center text-sm text-slate-400">
              এখনো কোনো হিসাব যোগ করা হয়নি।
            </p>
          ) : (
            <div className="space-y-2">
              {entries.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-800">{item.title}</p>
                    <p className="text-xs text-slate-400">{item.date}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-bold ${
                        item.type === "income"
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {item.type === "income" ? "+" : "-"}৳{item.amount}
                    </span>
                    <button
                      onClick={() =>
                        saveEntries(entries.filter((e) => e.id !== item.id))
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
