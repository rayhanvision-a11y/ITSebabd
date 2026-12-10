"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Coins,
  Briefcase,
  Shield,
  Plus,
  Trash2,
  Crown,
  RefreshCw,
} from "lucide-react";

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  credits: number;
  plan: string;
}

interface JobRow {
  id: string;
  org: string;
  post: string;
  deadline: string;
  url: string;
}

interface PaymentRow {
  id: string;
  userEmail: string | null;
  planName: string;
  amountBdt: number;
  paymentMethod: string;
  senderNumber: string | null;
  trxId: string | null;
  status: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const [me, setMe] = useState<UserRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  const [org, setOrg] = useState("");
  const [post, setPost] = useState("");
  const [deadline, setDeadline] = useState("");
  const [url, setUrl] = useState("");
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      setMe(meData.user ?? null);

      if (meData.user?.role === "ADMIN") {
        const [uRes, jRes, pRes] = await Promise.all([
          fetch("/api/admin/users"),
          fetch("/api/admin/jobs"),
          fetch("/api/admin/payments"),
        ]);
        const uData = await uRes.json();
        const jData = await jRes.json();
        const pData = await pRes.json();
        setUsers(uData.users ?? []);
        setJobs(jData.jobs ?? []);
        setPayments(pData.payments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const adjustCredits = async (userId: string, creditDelta: number) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, creditDelta }),
    });
    if (res.ok) {
      const { user } = await res.json();
      setUsers((prev) => prev.map((u) => (u.id === userId ? user : u)));
    }
  };

  const togglePlan = async (u: UserRow) => {
    const nextPlan = u.plan === "PRO" ? "FREE" : "PRO";
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: u.id, plan: nextPlan }),
    });
    if (res.ok) {
      const { user } = await res.json();
      setUsers((prev) => prev.map((x) => (x.id === u.id ? user : x)));
    }
  };

  const addJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ org, post, deadline, url }),
    });
    if (res.ok) {
      const { job } = await res.json();
      setJobs((prev) => [job, ...prev]);
      setOrg("");
      setPost("");
      setDeadline("");
      setUrl("");
    }
  };

  const deleteJob = async (id: string) => {
    const res = await fetch(`/api/admin/jobs?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setJobs((prev) => prev.filter((j) => j.id !== id));
    }
  };

  const handlePaymentAction = async (
    paymentId: string,
    action: "APPROVE" | "REJECT"
  ) => {
    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, action }),
    });
    if (res.ok) {
      loadAll();
    }
  };

  const syncJobsNow = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/sync/jobs", { method: "POST" });
      const data = await res.json();
      setSyncMsg(
        `Sync complete: ${data.added ?? 0} new circular(s) added (Total: ${data.total ?? jobs.length}).`
      );
      loadAll();
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-500">
        Loading Admin Dashboard...
      </div>
    );
  }

  if (!me || me.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Shield className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            Admin Access Required
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            অ্যাডমিন প্যানেল দেখতে হলে Admin অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
          </p>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const totalCredits = users.reduce((a, b) => a + b.credits, 0);
  const proCount = users.filter((u) => u.plan === "PRO").length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            ইউজার ক্রেডিট, প্রো প্যাকেজ এবং চাকরির সার্কুলার নিয়ন্ত্রণ করুন
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
          Signed in as {me.email}
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-indigo-600" /> Total Users
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {users.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Coins className="h-4 w-4 text-amber-500" /> Total Credits
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {totalCredits}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Crown className="h-4 w-4 text-emerald-600" /> Pro Accounts
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {proCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Briefcase className="h-4 w-4 text-sky-600" /> Active Job Circulars
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {jobs.length}
          </p>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            Users &amp; Credits Management
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-3">Name &amp; Email</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Plan</th>
                <th className="px-6 py-3">Credits</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-6 py-3.5">
                    <p className="font-bold text-slate-900">{u.name}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-6 py-3.5 font-semibold">{u.role}</td>
                  <td className="px-6 py-3.5">
                    <button
                      onClick={() => togglePlan(u)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        u.plan === "PRO"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {u.plan}
                    </button>
                  </td>
                  <td className="px-6 py-3.5 font-bold text-emerald-700">
                    {u.credits}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => adjustCredits(u.id, 10)}
                        className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        +10
                      </button>
                      <button
                        onClick={() => adjustCredits(u.id, 50)}
                        className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        +50
                      </button>
                      <button
                        onClick={() => adjustCredits(u.id, -10)}
                        className="rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-700 hover:bg-rose-100"
                      >
                        -10
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Requests Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            Payment Requests &amp; PRO Approvals ({payments.length})
          </h2>
        </div>
        {payments.length === 0 ? (
          <p className="px-6 py-6 text-center text-xs text-slate-400">
            No payment requests submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-3">User / Sender</th>
                  <th className="px-6 py-3">Plan &amp; Amount</th>
                  <th className="px-6 py-3">Method &amp; TrxID</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-6 py-3.5">
                      <p className="font-bold text-slate-900">
                        {p.userEmail ?? "Guest"}
                      </p>
                      <p className="text-slate-500">
                        {p.senderNumber ?? "No number"}
                      </p>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-bold text-slate-900">{p.planName}</p>
                      <p className="text-emerald-700 font-bold">
                        ৳{p.amountBdt}
                      </p>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold">{p.paymentMethod}</p>
                      <p className="font-mono text-slate-500">
                        {p.trxId ?? "—"}
                      </p>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          p.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-700"
                            : p.status === "REJECTED"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {p.status === "PENDING" && (
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => handlePaymentAction(p.id, "APPROVE")}
                            className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                          >
                            Approve PRO
                          </button>
                          <button
                            onClick={() => handlePaymentAction(p.id, "REJECT")}
                            className="rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-700 hover:bg-rose-100"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Job Circulars Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">
            Job Circulars Manager
          </h2>
          <button
            type="button"
            disabled={syncing}
            onClick={syncJobsNow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Auto-Sync Live Jobs"}
          </button>
        </div>
        {syncMsg && (
          <p className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            {syncMsg}
          </p>
        )}
        <form onSubmit={addJob} className="mb-6 grid gap-3 sm:grid-cols-5">
          <input
            required
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            placeholder="Organization"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            required
            value={post}
            onChange={(e) => setPost(e.target.value)}
            placeholder="Post / Title"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            required
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            placeholder="Deadline"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Apply URL"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Job
          </button>
        </form>

        <div className="space-y-2">
          {jobs.map((j) => (
            <div
              key={j.id}
              className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {j.org} — {j.post}
                </p>
                <p className="text-slate-500">
                  {j.deadline} • {j.url}
                </p>
              </div>
              <button
                onClick={() => deleteJob(j.id)}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
