import { useNavigate } from "react-router";
import { assetPath } from "~/components/Explore";
import { isDue } from "~/lib/plans";
import { useSession } from "~/session";

export function PlanBanner() {
  const { plans, catalog, pickSource, setAmountText, settlePlan } = useSession();
  const navigate = useNavigate();
  return plans.filter((plan) => isDue(plan, Date.now())).map((plan) => {
    const asset = catalog.assets.find((listed) => listed.id === plan.asset);
    const source = catalog.sources.find((listed) => listed.id === plan.source);
    if (!asset || !source) return null;
    const buy = () => {
      pickSource(plan.source);
      setAmountText(plan.amount);
      navigate(assetPath(asset));
    };
    return (
      <div key={plan.id} className="banner banner--faucet banner--plan">
        <span>Your {plan.every}ly buy is due: {plan.amount} {source.code} of {asset.code}.</span>
        <span className="banner__acts">
          <button type="button" className="faucet" onClick={buy}>Buy now</button>
          <button type="button" className="mini" onClick={() => settlePlan(plan.id)}>Skip</button>
        </span>
      </div>
    );
  });
}
