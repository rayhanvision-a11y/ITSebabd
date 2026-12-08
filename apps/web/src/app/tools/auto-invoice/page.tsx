"use client";

import { useState } from "react";
import { Plus, Trash2, Printer } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

interface InvoiceRow {
  id: string;
  desc: string;
  qty: number;
  price: number;
}

export default function AutoInvoicePage() {
  const [shopName, setShopName] = useState("রিভাস ডিজিটাল স্টুডিও অ্যান্ড কম্পিউটার");
  const [customer, setCustomer] = useState("মোঃ করিম উদ্দিন");
  const [discount, setDiscount] = useState(0);
  const [rows, setRows] = useState<InvoiceRow[]>([
    { id: "1", desc: "পাসপোর্ট সাইজ ছবি (৮ কপি)", qty: 1, price: 60 },
    { id: "2", desc: "NID লেমিনেটিং ও প্রিন্ট", qty: 1, price: 40 },
  ]);

  const subtotal = rows.reduce((acc, r) => acc + r.qty * r.price, 0);
  const total = Math.max(0, subtotal - discount);

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: Date.now().toString(), desc: "নতুন সার্ভিস", qty: 1, price: 50 },
    ]);
  };

  return (
    <ToolShell
      title="Auto Invoice & Cash Memo"
      bnSubtitle="দোকানের কাস্টমার বিল, ক্যাশ মেমো ও রিসিট প্রিন্ট"
      badge="Free • Print Ready"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <input
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Shop Name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          />
          <input
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            placeholder="Customer Name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <div className="space-y-2">
            {rows.map((r, idx) => (
              <div key={r.id} className="grid grid-cols-12 gap-2">
                <input
                  value={r.desc}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, desc: e.target.value } : item
                      )
                    )
                  }
                  className="col-span-6 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={r.qty}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, qty: Number(e.target.value) }
                          : item
                      )
                    )
                  }
                  className="col-span-2 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={r.price}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, price: Number(e.target.value) }
                          : item
                      )
                    )
                  }
                  className="col-span-3 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                />
                <button
                  onClick={() =>
                    setRows((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="col-span-1 flex items-center justify-center text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={addRow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Item
          </button>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Discount (৳)
            </label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Printer className="h-4 w-4" />
            Print Cash Memo
          </button>
        </div>

        <div className="lg:col-span-7">
          <div className="mx-auto max-w-lg rounded-xl border border-slate-300 bg-white p-8 shadow-sm">
            <div className="border-b-2 border-slate-900 pb-4 text-center">
              <h2 className="text-lg font-extrabold text-slate-900">
                {shopName}
              </h2>
              <p className="text-xs text-slate-500">ক্যাশ মেমো / ইনভয়েস</p>
            </div>
            <div className="mt-4 flex justify-between text-xs text-slate-600">
              <span>ক্রেতা: {customer}</span>
              <span>তারিখ: ০৮/১২/২০২৬</span>
            </div>

            <table className="mt-5 w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-left">
                  <th className="py-2">বিবরণ</th>
                  <th className="py-2 text-center">পরিমাণ</th>
                  <th className="py-2 text-right">মোট (৳)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100">
                    <td className="py-2">{r.desc}</td>
                    <td className="py-2 text-center">{r.qty}</td>
                    <td className="py-2 text-right font-semibold">
                      ৳{r.qty * r.price}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1 text-right text-sm">
              <p className="text-xs text-slate-500">সাবটোটাল: ৳{subtotal}</p>
              {discount > 0 && (
                <p className="text-xs text-rose-600">ছাড়: -৳{discount}</p>
              )}
              <p className="text-base font-extrabold text-slate-900">
                সর্বমোট: ৳{total}
              </p>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
