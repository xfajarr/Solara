import type { EarnVenue } from "~/lib/stellar/venues";
import { useDeposits } from "@/hooks/useDeposits";
import type { Deposit } from "@/hooks/useDeposits";
import { useEarn } from "@/hooks/useEarn";
import { useSession } from "@/session";

export function useEarnDesk(venues: EarnVenue[]) {
  const { network, held, amount, wallet } = useSession();
  const deposits = useDeposits({ network, address: wallet.account.data ? wallet.address : null, source: held, venues });
  const earn = useEarn({
    network,
    wallet,
    onDone: () => {
      wallet.account.reload();
      deposits.reload();
    }
  });
  const deposit = (venue: EarnVenue) => {
    if (amount) earn.open({ direction: "in", venue, source: held, amount });
  };
  const withdraw = ({ venue, amount: inside, exit }: Deposit) => earn.open({ direction: "out", venue, source: held, amount: inside, exit });
  return { deposits, earn, deposit, withdraw };
}
