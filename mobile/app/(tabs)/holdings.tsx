import { TabScreen } from "@/components/TabScreen";
import { Title } from "@/components/Title";
import { useSession } from "@/session";

export default function Holdings() {
  const { mode } = useSession();
  return <TabScreen><Title>{mode === "pro" ? "Portfolio" : "Holdings"}</Title></TabScreen>;
}
