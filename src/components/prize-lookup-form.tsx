"use client";

import Image from "next/image";
import { FormEvent, useReducer, useState } from "react";
import { CheckCircle2, Gift, Search, ShieldCheck } from "lucide-react";
import { isValidWhatsapp } from "@/lib/champion-guess";
import {
  GENERAL_REDEMPTION_TERMS,
  type PublicPrizeResult,
} from "@/lib/prize-redemptions";
import {
  initialLookupState,
  lookupReducer,
} from "@/lib/prize-lookup-state";

const statusStyles = {
  available: "bg-[#128c4a] text-white",
  redeemed: "bg-slate-700 text-white",
  expired: "bg-[#d71920] text-white",
};

const statusLabels = {
  available: "Available · 可兑换",
  redeemed: "Already Redeemed · 已兑换",
  expired: "Expired · 已逾期",
};

function formatMalaysiaDate(value: string) {
  return new Intl.DateTimeFormat("en-MY", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date(value));
}

export function PrizeLookupForm() {
  const [phone, setPhone] = useState("");
  const [state, dispatch] = useReducer(lookupReducer, initialLookupState);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValidWhatsapp(phone)) {
      dispatch({
        type: "validation_error",
        message: "请输入有效手机号码。Please enter a valid phone number.",
      });
      return;
    }

    dispatch({ type: "submit" });

    try {
      const response = await fetch("/api/prize-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        prize?: PublicPrizeResult;
        error?: string;
      };

      if (response.ok && payload.prize) {
        dispatch({ type: "success", result: payload.prize });
        return;
      }

      dispatch({
        type:
          response.status === 404
            ? "not_found"
            : response.status === 429
              ? "rate_limited"
              : "server_error",
        message:
          payload.error ||
          "暂时无法查询，请重试。Unable to check your prize right now.",
      });
    } catch {
      dispatch({
        type: "server_error",
        message: "暂时无法查询，请重试。Unable to check your prize right now.",
      });
    }
  }

  return (
    <div className="grid gap-6">
      <form
        onSubmit={submit}
        className="rounded-3xl bg-white p-5 text-[#071525] shadow-2xl shadow-black/25 md:p-8"
      >
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#d71920] text-white">
            <Gift size={24} />
          </span>
          <div>
            <p className="text-sm font-black uppercase tracking-[0.2em] text-[#9a6a00]">
              FIFA 2026 Rewards
            </p>
            <h1 className="mt-1 text-3xl font-black md:text-4xl">
              查询我的奖品
            </h1>
            <p className="mt-1 text-slate-600">Check My Prize</p>
          </div>
        </div>

        <p className="mt-6 leading-7 text-slate-600">
          输入参加活动时使用的手机号码，即可查看您的奖品。
          <br />
          Enter the phone number used for the campaign.
        </p>

        <label className="mt-6 grid gap-2 text-sm font-black">
          手机号码 · Phone Number
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            inputMode="tel"
            autoComplete="tel"
            placeholder="例如 / e.g. 0123456789"
            className="h-14 rounded-xl border border-slate-300 bg-white px-4 text-lg font-bold"
          />
        </label>

        {state.message ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800"
          >
            {state.message}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={state.status === "loading"}
          className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#f4c542] px-5 text-lg font-black text-[#071525] shadow-lg shadow-yellow-600/20 disabled:opacity-60"
        >
          <Search size={20} />
          {state.status === "loading"
            ? "查询中 · Checking..."
            : "查询奖品 · Check My Prize"}
        </button>
      </form>

      {state.result ? <PrizeResultCard result={state.result} /> : null}
    </div>
  );
}

function PrizeResultCard({ result }: { result: PublicPrizeResult }) {
  const { prize } = result;

  return (
    <article className="overflow-hidden rounded-3xl bg-white text-[#071525] shadow-2xl shadow-black/25">
      <div className="bg-[#071525] p-5 text-white md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-black text-[#f4c542]">
              恭喜 {result.name} · Congratulations
            </p>
            <h2 className="mt-2 text-3xl font-black">
              {prize.tierZh} · {prize.tierEn}
            </h2>
          </div>
          <span
            className={`rounded-full px-4 py-2 text-sm font-black ${statusStyles[result.status]}`}
          >
            {statusLabels[result.status]}
          </span>
        </div>
      </div>

      <div className="p-4 md:p-7">
        <div className="overflow-hidden rounded-2xl border border-[#c6922d]/40 bg-[#fff9ef]">
          <Image
            src={prize.image}
            alt={`${prize.tierEn}: ${prize.nameEn}`}
            width={1536}
            height={1024}
            sizes="(max-width: 768px) 100vw, 720px"
            className="h-auto w-full"
            priority
          />
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xl font-black">{prize.nameZh}</div>
            <div className="mt-1 text-slate-600">{prize.nameEn}</div>
          </div>
          <div className="shrink-0 text-3xl font-black text-[#d71920]">
            RM{prize.value}
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-[#f4c542]/60 bg-yellow-50 p-5">
          <div className="flex gap-3">
            {result.status === "available" ? (
              <CheckCircle2 className="shrink-0 text-[#128c4a]" />
            ) : (
              <ShieldCheck className="shrink-0 text-slate-600" />
            )}
            <div>
              <div className="font-black">
                有效期至 · Valid until 30 September 2026
              </div>
              {result.redeemedAt ? (
                <div className="mt-1 text-sm text-slate-600">
                  Redeemed on {formatMalaysiaDate(result.redeemedAt)}
                </div>
              ) : (
                <div className="mt-1 text-sm text-slate-600">
                  Please present this page to outlet staff for redemption.
                </div>
              )}
            </div>
          </div>
        </div>

        <section className="mt-6">
          <h3 className="text-xl font-black">兑换条件 · Redemption Conditions</h3>
          <div className="mt-3 grid gap-3">
            {prize.conditions.map((condition) => (
              <div
                key={condition.en}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="font-bold">{condition.zh}</div>
                <div className="mt-1 text-sm text-slate-600">{condition.en}</div>
              </div>
            ))}
          </div>
        </section>

        <details className="mt-6 rounded-2xl bg-slate-100 p-5">
          <summary className="cursor-pointer font-black">
            通用条款 · General Terms and Conditions
          </summary>
          <div className="mt-4 grid gap-3">
            {GENERAL_REDEMPTION_TERMS.map((term) => (
              <div key={term.en}>
                <div className="font-bold">{term.zh}</div>
                <div className="text-sm text-slate-600">{term.en}</div>
              </div>
            ))}
          </div>
        </details>
      </div>
    </article>
  );
}
