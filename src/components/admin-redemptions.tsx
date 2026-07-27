"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  filterRedemptions,
  summarizeRedemptions,
  type AdminRedemptionRow,
} from "@/lib/admin-redemptions";
import {
  PRIZE_CATALOG,
  redemptionStatus,
  type PrizeKey,
  type RedemptionStatus,
} from "@/lib/prize-redemptions";

const prizeOptions = Object.values(PRIZE_CATALOG);

const statusLabels: Record<RedemptionStatus, string> = {
  available: "Available",
  redeemed: "Already Redeemed",
  expired: "Expired",
};

const statusClasses: Record<RedemptionStatus, string> = {
  available: "bg-green-100 text-green-800",
  redeemed: "bg-slate-200 text-slate-700",
  expired: "bg-red-100 text-red-800",
};

function formatRedemptionTime(value: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-MY", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date(value));
}

export function AdminRedemptions({
  rows,
  loadError,
}: {
  rows: AdminRedemptionRow[];
  loadError?: string;
}) {
  const router = useRouter();
  const [phoneQuery, setPhoneQuery] = useState("");
  const [prizeKey, setPrizeKey] = useState<PrizeKey | "all">("all");
  const [status, setStatus] = useState<RedemptionStatus | "all">("all");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState(loadError || "");
  const now = new Date();

  const summary = summarizeRedemptions(rows, now);
  const filteredRows = filterRedemptions(
    rows,
    { phoneQuery, prizeKey, status },
    now,
  );

  async function redeem(row: AdminRedemptionRow) {
    const prize = PRIZE_CATALOG[row.prizeKey];
    const confirmed = window.confirm(
      `Redeem this prize?\n\n${row.name}\n${row.phone}\n${prize.tierEn}: ${prize.nameEn}`,
    );
    if (!confirmed) return;

    setLoadingId(row.id);
    setMessage("");

    try {
      const response = await fetch("/api/admin/redemptions/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ redemptionId: row.id }),
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };
      setMessage(
        payload.message ||
          payload.error ||
          (response.ok
            ? "Prize redeemed successfully."
            : "Unable to redeem this prize."),
      );
      router.refresh();
    } catch {
      setMessage("Unable to redeem this prize right now.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Real Participants" value={summary.total} tone="dark" />
        <SummaryCard label="Available" value={summary.available} tone="gold" />
        <SummaryCard label="Redeemed" value={summary.redeemed} tone="green" />
        <SummaryCard label="Expired" value={summary.expired} tone="red" />
      </div>

      <div className="mt-6 rounded-2xl bg-white p-4 shadow">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px_200px]">
          <label className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={phoneQuery}
              onChange={(event) => setPhoneQuery(event.target.value)}
              inputMode="tel"
              placeholder="Search phone number"
              className="h-12 w-full rounded-xl border border-slate-200 pl-11 pr-4 font-bold"
            />
          </label>
          <select
            value={prizeKey}
            onChange={(event) =>
              setPrizeKey(event.target.value as PrizeKey | "all")
            }
            className="h-12 rounded-xl border border-slate-200 px-4 font-bold"
          >
            <option value="all">All prizes</option>
            {prizeOptions.map((prize) => (
              <option key={prize.key} value={prize.key}>
                {prize.tierEn}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as RedemptionStatus | "all")
            }
            className="h-12 rounded-xl border border-slate-200 px-4 font-bold"
          >
            <option value="all">All statuses</option>
            <option value="available">Available</option>
            <option value="redeemed">Already Redeemed</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        {message ? (
          <div
            role="status"
            className="mt-4 rounded-xl bg-slate-100 p-4 text-sm font-bold text-slate-700"
          >
            {message}
          </div>
        ) : null}

        <div className="mt-4 text-sm font-bold text-slate-500">
          Showing {filteredRows.length} of {rows.length} participants
        </div>
      </div>

      <div className="mt-6 hidden overflow-hidden rounded-2xl bg-white shadow md:block">
        <div className="overflow-x-auto">
          <div className="min-w-[1050px]">
            <div className="grid grid-cols-[1.2fr_150px_1.5fr_90px_150px_170px_150px] gap-3 bg-slate-50 px-4 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-500">
              <span>Player</span>
              <span>Phone</span>
              <span>Prize</span>
              <span>Value</span>
              <span>Status</span>
              <span>Redeemed Time</span>
              <span>Action</span>
            </div>
            <div className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <RedemptionTableRow
                  key={row.id}
                  row={row}
                  loading={loadingId === row.id}
                  onRedeem={redeem}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:hidden">
        {filteredRows.map((row) => (
          <RedemptionMobileCard
            key={row.id}
            row={row}
            loading={loadingId === row.id}
            onRedeem={redeem}
          />
        ))}
      </div>

      {!filteredRows.length ? (
        <div className="mt-6 rounded-2xl bg-white p-8 text-center font-bold text-slate-500 shadow">
          No participant matches this search.
        </div>
      ) : null}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "dark" | "gold" | "green" | "red";
}) {
  const tones = {
    dark: "bg-[#071525] text-white",
    gold: "bg-[#f4c542] text-[#071525]",
    green: "bg-[#128c4a] text-white",
    red: "bg-[#d71920] text-white",
  };
  return (
    <div className={`rounded-2xl p-5 shadow ${tones[tone]}`}>
      <div className="text-sm font-black opacity-75">{label}</div>
      <div className="mt-2 text-3xl font-black">{value}</div>
    </div>
  );
}

function RedemptionTableRow({
  row,
  loading,
  onRedeem,
}: {
  row: AdminRedemptionRow;
  loading: boolean;
  onRedeem: (row: AdminRedemptionRow) => void;
}) {
  const prize = PRIZE_CATALOG[row.prizeKey];
  const rowStatus = redemptionStatus(row);
  return (
    <div className="grid grid-cols-[1.2fr_150px_1.5fr_90px_150px_170px_150px] items-center gap-3 px-4 py-4 text-sm">
      <strong>{row.name}</strong>
      <span>{row.phone}</span>
      <span className="font-bold">{prize.tierEn}</span>
      <span className="font-black">RM{prize.value}</span>
      <StatusBadge status={rowStatus} />
      <span className="text-slate-500">
        {formatRedemptionTime(row.redeemedAt)}
      </span>
      <RedeemButton
        row={row}
        status={rowStatus}
        loading={loading}
        onRedeem={onRedeem}
      />
    </div>
  );
}

function RedemptionMobileCard({
  row,
  loading,
  onRedeem,
}: {
  row: AdminRedemptionRow;
  loading: boolean;
  onRedeem: (row: AdminRedemptionRow) => void;
}) {
  const prize = PRIZE_CATALOG[row.prizeKey];
  const rowStatus = redemptionStatus(row);
  return (
    <article className="rounded-2xl bg-white p-5 shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">{row.name}</h2>
          <p className="mt-1 text-sm text-slate-500">{row.phone}</p>
        </div>
        <StatusBadge status={rowStatus} />
      </div>
      <div className="mt-4 rounded-xl bg-slate-50 p-4">
        <div className="font-black">{prize.tierEn}</div>
        <div className="mt-1 text-sm text-slate-600">{prize.nameEn}</div>
        <div className="mt-2 text-xl font-black text-[#d71920]">
          RM{prize.value}
        </div>
      </div>
      {row.redeemedAt ? (
        <div className="mt-3 text-sm text-slate-500">
          Redeemed {formatRedemptionTime(row.redeemedAt)}
        </div>
      ) : null}
      <div className="mt-4">
        <RedeemButton
          row={row}
          status={rowStatus}
          loading={loading}
          onRedeem={onRedeem}
        />
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: RedemptionStatus }) {
  return (
    <span
      className={`w-fit rounded-full px-3 py-1 text-xs font-black ${statusClasses[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

function RedeemButton({
  row,
  status,
  loading,
  onRedeem,
}: {
  row: AdminRedemptionRow;
  status: RedemptionStatus;
  loading: boolean;
  onRedeem: (row: AdminRedemptionRow) => void;
}) {
  const disabled = loading || status !== "available";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onRedeem(row)}
      className={`w-full rounded-xl px-4 py-3 text-xs font-black ${
        status === "available"
          ? "bg-[#d71920] text-white"
          : "bg-slate-200 text-slate-500"
      } disabled:cursor-not-allowed disabled:opacity-70`}
    >
      {loading
        ? "Redeeming..."
        : status === "available"
          ? "Redeem"
          : statusLabels[status]}
    </button>
  );
}
