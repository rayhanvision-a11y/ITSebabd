"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export default function TodoListPage() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [text, setText] = useState("");

  useEffect(() => {
    const id = setTimeout(() => {
      const saved = localStorage.getItem("revus_todos");
      if (saved) setTodos(JSON.parse(saved));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const save = (next: TodoItem[]) => {
    setTodos(next);
    localStorage.setItem("revus_todos", JSON.stringify(next));
  };

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    save([{ id: Date.now().toString(), text: text.trim(), done: false }, ...todos]);
    setText("");
  };

  return (
    <ToolShell
      title="মনে রাখুন (Todo List)"
      bnSubtitle="কাস্টমারের পেন্ডিং কাজ ও অর্ডারের তালিকা মনে রাখুন"
      badge="Free • Auto Saved"
    >
      <div className="mx-auto max-w-2xl space-y-5">
        <form
          onSubmit={addTodo}
          className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="যেমন: করিম ভাইয়ের পাসপোর্ট ছবি বিকাল ৫টায় ডেলিভারি..."
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {todos.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              কোনো পেন্ডিং কাজ নেই।
            </p>
          ) : (
            todos.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5"
              >
                <button
                  onClick={() =>
                    save(
                      todos.map((x) =>
                        x.id === t.id ? { ...x, done: !x.done } : x
                      )
                    )
                  }
                  className="flex items-center gap-2.5 text-left text-sm"
                >
                  {t.done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-400" />
                  )}
                  <span className={t.done ? "line-through text-slate-400" : "text-slate-800"}>
                    {t.text}
                  </span>
                </button>
                <button
                  onClick={() => save(todos.filter((x) => x.id !== t.id))}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </ToolShell>
  );
}
