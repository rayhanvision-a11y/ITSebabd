"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, Trash2, MessageCircle, CheckCircle2, Users, Wallet } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

interface Entry {
  id: string;
  title: string;
  amount: number;
  type: "income" | "expense";
  date: string;
}

interface CustomerBill {
  id: string;
  customerName: string;
  phone: string;
  service: string;
  total: number;
  paid: number;
  date: string;
}

export default function ItHisabPage() {
  const [activeTab, setActiveTab] = useState<"crm" | "daily">("crm");
  const [shopName, setShopName] = useState("ITSebaBD ডিজিটাল স্টুডিও");

  // Daily income/expense state
  const [entries, setEntries] = useState<Entry[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">("income");

  // Mini-CRM & Due state
  const [bills, setBills] = useState<CustomerBill[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("NID প্রিন্ট ও অনলাইন আবেদন");
  const [totalBill, setTotalBill] = useState("");
  const [paidAmount, setPaidAmount] = useState("");

  const idSeqRef = useRef(1);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const saved = localStorage.getItem("revus_hisab_entries");
        if (saved) setEntries(JSON.parse(saved));
        const savedBills = localStorage.getItem("itsebabd_crm_bills");
        if (savedBills) setBills(JSON.parse(savedBills));
        const savedShop = localStorage.getItem("itsebabd_crm_shop");
        if (savedShop) setShopName(savedShop);
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const saveEntries = (next: Entry[]) => {
    setEntries(next);
    localStorage.setItem("revus_hisab_entries", JSON.stringify(next));
  };

  const saveBills = (next: CustomerBill[]) => {
    setBills(next);
    localStorage.setItem("itsebabd_crm_bills", JSON.stringify(next));
  };

  const updateShopName = (val: string) => {
    setShopName(val);
    localStorage.setItem("itsebabd_crm_shop", val);
  };

  const addEntry = () => {
    const num = Number(amount);
    if (!title.trim() || !num) return;
    saveEntries([
      {
        id: `entry-${idSeqRef.current++}-${entries.length}`,
        title: title.trim(),
        amount: num,
        type,
        date: new Date().toLocaleDateString("bn-BD"),
      },
      ...entries,
    ]);
    setTitle("");
    setAmount("");
  };

  const addBill = () => {
    const total = Number(totalBill);
    const paid = Number(paidAmount || 0);
    if (!customerName.trim() || !total) return;

    const newBill: CustomerBill = {
      id: `bill-${idSeqRef.current++}-${bills.length}`,
      customerName: customerName.trim(),
      phone: phone.trim(),
      service: service.trim() || "কম্পিউটার সেবা",
      total,
      paid: Math.min(total, Math.max(0, paid)),
      date: new Date().toLocaleDateString("bn-BD"),
    };
    saveBills([newBill, ...bills]);

    // Also log cash received into daily income automatically
    if (newBill.paid > 0) {
      saveEntries([
        {
          id: `inc-${idSeqRef.current++}-${entries.length}`,
          title: `${newBill.customerName} (${newBill.service})`,
          amount: newBill.paid,
          type: "income",
          date: newBill.date,
        },
        ...entries,
      ]);
    }

    setCustomerName("");
    setPhone("");
    setTotalBill("");
    setPaidAmount("");
  };

  const markBillPaid = (id: string) => {
    const target = bills.find((b) => b.id === id);
    if (!target) return;
    const due = Math.max(0, target.total - target.paid);
    saveBills(bills.map((b) => (b.id === id ? { ...b, paid: b.total } : b)));
    if (due > 0) {
      saveEntries([
        {
          id: `due-${idSeqRef.current++}-${entries.length}`,
          title: `বকেয়া আদায়: ${target.customerName}`,
          amount: due,
          type: "income",
          date: new Date().toLocaleDateString("bn-BD"),
        },
        ...entries,
      ]);
    }
  };

  const openWhatsAppReceipt = (b: CustomerBill) => {
    const due = Math.max(0, b.total - b.paid);
    const digits = b.phone.replace(/\D/g, "");
    const waPhone = digits.startsWith("88")
      ? digits
      : digits.startsWith("0")
      ? `88${digits}`
      : digits;

    const msg = [
      `*${shopName}* — ডিজিটাল রসিদ`,
      `তারিখ: ${b.date}`,
      `কাস্টমার: ${b.customerName}`,
      `সেবা: ${b.service}`,
      `মোট বিল: ৳${b.total}`,
      `জমা: ৳${b.paid}`,
      due > 0 ? `*বকেয়া (Due): ৳${due}*` : `স্ট্যাটাস: পরিশোধিত (Paid) ✓`,
      `ধন্যবাদ!`,
    ].join("\n");

    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const totalIncome = entries
    .filter((e) => e.type === "income")
    .reduce((s, e) => s + e.amount, 0);
  const totalExpense = entries
    .filter((e) => e.type === "expense")
    .reduce((s, e) => s + e.amount, 0);
  const totalDue = bills.reduce((s, b) => s + Math.max(0, b.total - b.paid), 0);
  const totalBilled = bills.reduce((s, b) => s + b.total, 0);

  return (
    <ToolShell
      title="IT Hisab — Mini-CRM, বকেয়া ও WhatsApp রসিদ"
      bnSubtitle="কাস্টমারের বিল, নগদ/বকেয়া হিসাব এবং ১-ক্লিকে WhatsApp ডিজিটাল রসিদ পাঠান"
      badge="Cyber Cafe CRM • WhatsApp Receipt"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              মোট আয় (নগদ)
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-800 dark:text-emerald-200">
              ৳ {totalIncome.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              মোট বকেয়া (Due)
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-800 dark:text-amber-200">
              ৳ {totalDue.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/30">
            <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
              মোট খরচ
            </p>
            <p className="mt-1 text-2xl font-extrabold text-rose-800 dark:text-rose-200">
              ৳ {totalExpense.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              নিট ব্যালেন্স
            </p>
            <p className="mt-1 text-2xl font-extrabold text-indigo-800 dark:text-indigo-200">
              ৳ {(totalIncome - totalExpense).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Mode Switch Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setActiveTab("crm")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === "crm"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Users className="h-3.5 w-3.5" /> কাস্টমার বিল ও বকেয়া ({bills.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("daily")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === "daily"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Wallet className="h-3.5 w-3.5" /> দৈনিক আয়-ব্যয় ({entries.length})
            </button>
          </div>

          <input
            value={shopName}
            onChange={(e) => updateShopName(e.target.value)}
            placeholder="আপনার দোকানের নাম (রসিদে যাবে)"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          />
        </div>

        {activeTab === "crm" ? (
          <>
            {/* Add Customer Bill Form */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                নতুন কাস্টমার বিল যোগ করুন (মোট বিল: ৳{totalBilled.toLocaleString()})
              </h2>
              <div className="grid gap-3 sm:grid-cols-6">
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="কাস্টমারের নাম *"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:col-span-2"
                />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="মোবাইল (WhatsApp)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:col-span-2"
                />
                <input
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  placeholder="কাজের বিবরণ"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:col-span-2"
                />
                <input
                  type="number"
                  value={totalBill}
                  onChange={(e) => setTotalBill(e.target.value)}
                  placeholder="মোট বিল (৳) *"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:col-span-2"
                />
                <input
                  type="number"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="জমা দিয়েছে (৳)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:col-span-2"
                />
                <button
                  type="button"
                  onClick={addBill}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 sm:col-span-2"
                >
                  <Plus className="h-4 w-4" /> বিল সেভ করুন
                </button>
              </div>
            </div>

            {/* Customer Bills List */}
            <div className="space-y-2.5">
              {bills.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900">
                  কোনো কাস্টমার বিল এখনো যোগ করা হয়নি।
                </div>
              ) : (
                bills.map((b) => {
                  const due = Math.max(0, b.total - b.paid);
                  return (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                            {b.customerName}
                          </span>
                          {b.phone && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {b.phone}
                            </span>
                          )}
                          {due > 0 ? (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              বাকি: ৳{due}
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              পরিশোধিত ✓
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {b.service} • মোট: ৳{b.total} • জমা: ৳{b.paid} • {b.date}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openWhatsAppReceipt(b)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp রসিদ
                        </button>
                        {due > 0 && (
                          <button
                            type="button"
                            onClick={() => markBillPaid(b.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> পরিশোধ
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            saveBills(bills.filter((x) => x.id !== b.id))
                          }
                          className="rounded-xl border border-rose-200 p-1.5 text-rose-500 hover:bg-rose-50 dark:border-rose-900"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="বিবরণ (যেমন: পাসপোর্ট ছবি ১০ কপি)"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="টাকা"
                className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "income" | "expense")}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="income">আয় (+)</option>
                <option value="expense">খরচ (-)</option>
              </select>
              <button
                onClick={addEntry}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" /> যোগ করুন
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {entries.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">
                  কোনো হিসাব এখনো যোগ করা হয়নি।
                </p>
              ) : (
                entries.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {e.title}
                      </p>
                      <p className="text-xs text-slate-400">{e.date}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm font-extrabold ${
                          e.type === "income"
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {e.type === "income" ? "+" : "-"} ৳ {e.amount}
                      </span>
                      <button
                        onClick={() =>
                          saveEntries(entries.filter((x) => x.id !== e.id))
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </ToolShell>
  );
}
