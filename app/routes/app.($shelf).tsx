import { useParams, useSearchParams } from "react-router";
import { useEffect } from "react";
import { BuyFlow } from "~/components/BuyFlow";
import { Explore } from "~/components/Explore";
import { FaucetBanner } from "~/components/FaucetBanner";
import { PlanBanner } from "~/components/PlanBanner";
import { Stage } from "~/components/Stage";
import { useSession } from "~/session";

export default function Buy() {
  const { catalog, select, mode } = useSession();
  const { shelf = "" } = useParams();
  const [params] = useSearchParams();
  const wanted = (params.get("want") || "").toLowerCase();

  useEffect(() => {
    const pick = catalog.assets.find((asset) => asset.code.toLowerCase() === wanted) || catalog.assets.find((asset) => asset.shelf === shelf);
    if (pick) select(pick.id);
  }, [shelf, wanted, catalog, select]);

  return (
    <Stage labelledBy="buy-title" wide={mode === "pro"}>
      <FaucetBanner />
      <PlanBanner />
      {mode === "pro" ? <Explore /> : (
        <>
          <h1 className="sr-only" id="buy-title">Buy real-world assets on Stellar</h1>
          <BuyFlow />
        </>
      )}
    </Stage>
  );
}
