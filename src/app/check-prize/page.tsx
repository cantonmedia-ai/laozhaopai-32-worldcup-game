import { ChampionShell } from "@/components/champion-shell";
import { PrizeLookupForm } from "@/components/prize-lookup-form";

export default function CheckPrizePage() {
  return (
    <ChampionShell active="/check-prize">
      <section className="relative overflow-hidden px-4 py-10 md:py-16">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(244,197,66,0.2),transparent_32%),radial-gradient(circle_at_80%_35%,rgba(215,25,32,0.16),transparent_32%)]" />
        <div className="relative mx-auto max-w-3xl">
          <PrizeLookupForm />
        </div>
      </section>
    </ChampionShell>
  );
}
