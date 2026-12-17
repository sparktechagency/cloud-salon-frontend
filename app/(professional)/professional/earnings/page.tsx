"use client";

import React, { useEffect, useState } from "react";
import { Wallet, ArrowUpRight, DollarSign, Clock, Loader2 } from "lucide-react";
import { getToken } from "@/utils/storage";
import { toast } from "sonner";

interface WalletData {
  availableBalance: number;
  pendingBalance: number;
  status: string;
  currency: string;
  gatewayBankInfo?: {
    stripe?: {
      stripeAccountId?: string;
      bankName?: string;
      accountNumberLast4?: string;
      payoutsEnabled?: boolean;
    };
  };
}

interface TxnItem {
  _id: string;
  uid?: string;
  type: string;
  amount: number;
  platformFee?: number;
  netAmount?: number;
  status: string;
  createdAt: string;
}

export default function ProfessionalEarningsPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<TxnItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const [walletRes, txnRes] = await Promise.all([
        fetch("/api/v1/wallets/me", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/v1/transactions/me?limit=20", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const walletJson = await walletRes.json();
      const txnJson = await txnRes.json();
      if (walletRes.ok && walletJson?.data) setWallet(walletJson.data);
      if (txnRes.ok && Array.isArray(txnJson?.data)) {
        setTransactions(txnJson.data);
      }
    } catch {
      toast.error("Failed to load wallet and transactions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConnectStripe = async () => {
    try {
      const token = getToken();
      const res = await fetch("/api/v1/wallets/payout-method/connect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currency: "USD",
          gatewayBankInfo: { stripe: {} },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Failed to connect payout method");
        return;
      }
      if (json?.data?.onboardingUrl) {
        window.location.href = json.data.onboardingUrl;
      } else {
        toast.success("Stripe payout onboarding initiated");
      }
    } catch {
      toast.error("Failed to connect payout method");
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) return;
    setWithdrawing(true);
    try {
      const token = getToken();
      const res = await fetch("/api/v1/wallets/payout-withdrawal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: num }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Withdrawal failed");
        return;
      }
      toast.success("Payout withdrawal initiated!");
      setAmount("");
      loadData();
    } catch {
      toast.error("Withdrawal failed");
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading earnings...
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="w-6 h-6 text-[#D99722]" />
            Earnings & Payouts
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your available balance, pending earnings, and Stripe payouts.
          </p>
        </div>

        <button
          type="button"
          onClick={handleConnectStripe}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          {wallet?.gatewayBankInfo?.stripe?.payoutsEnabled
            ? "Update Stripe Payout Account"
            : "Connect Stripe Payouts"}
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-5 space-y-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
            Available Balance
          </p>
          <p className="text-2xl font-bold">
            ${Number(wallet?.availableBalance || 0).toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5 space-y-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            Pending Balance
          </p>
          <p className="text-2xl font-bold">
            ${Number(wallet?.pendingBalance || 0).toFixed(2)}
          </p>
        </div>

        <form
          onSubmit={handleWithdraw}
          className="rounded-xl border bg-card p-5 flex flex-col justify-between gap-2"
        >
          <label className="text-xs font-medium text-muted-foreground">
            Withdraw Amount (USD)
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-lg border bg-background px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              disabled={withdrawing}
              className="rounded-lg bg-[#D99722] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#c2851a] disabled:opacity-60"
            >
              {withdrawing ? "..." : "Withdraw"}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="p-4 border-b font-semibold text-sm">
          Recent Transactions
        </div>
        {transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No transactions recorded yet.
          </div>
        ) : (
          <div className="divide-y">
            {transactions.map((txn) => (
              <div
                key={txn._id}
                className="p-4 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-medium capitalize">
                    {txn.type} {txn.uid ? `(${txn.uid})` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(txn.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    ${Number(txn.netAmount ?? txn.amount ?? 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {txn.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
