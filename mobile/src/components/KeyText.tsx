import { Txt } from "@/components/Txt";

const GROUP = /.{1,4}/g;

export function KeyText({ text, centred = false }: { text: string; centred?: boolean }) {
  return <Txt size={16} weight="medium" style={{ lineHeight: 26, fontVariant: ["tabular-nums"], textAlign: centred ? "center" : "left" }}>{(text.match(GROUP) ?? []).join(" ")}</Txt>;
}
