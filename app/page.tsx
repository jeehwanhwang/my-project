import { TarotApp } from "@/components/tarot/tarot-app";
import { isVisitorLimited } from "@/lib/tarot/session";

export default async function Home() {
  const limited = await isVisitorLimited();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-8 [word-break:keep-all] [overflow-wrap:anywhere]">
      <TarotApp initialLimited={limited} />
    </main>
  );
}
