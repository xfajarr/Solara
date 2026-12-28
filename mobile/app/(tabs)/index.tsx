import { useState } from "react";
import { Answer } from "@/components/Answer";
import { Ask } from "@/components/Ask";
import { Explore } from "@/components/Explore";
import { TabScreen } from "@/components/TabScreen";
import { useSession } from "@/session";

export default function Home() {
  const { mode, selected, markets } = useSession();
  const [pulled, setPulled] = useState(false);

  if (mode === "lite") {
    return (
      <TabScreen>
        <Ask fixed={false} />
        <Answer asset={selected} />
      </TabScreen>
    );
  }
  const refresh = () => {
    setPulled(true);
    markets.reload();
  };
  return <TabScreen refreshing={pulled && markets.status === "loading"} onRefresh={refresh}><Explore /></TabScreen>;
}
