import { Linking, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { formatTokens, inWords, locale } from "~/lib/format";
import type { Asset, Source, SwapRoute } from "~/lib/stellar/types";
import { Bone } from "@/components/Bone";
import { Coin } from "@/components/Coin";
import { Icon } from "@/components/Icon";
import { SmallButton } from "@/components/SmallButton";
import { Txt } from "@/components/Txt";
import { useQuote } from "@/hooks/useQuote";
import type { Quote } from "@/hooks/useQuote";
import { useSession } from "@/session";
import { color, fluid, radius, shadow } from "@/theme";

type Words = { label: string; words: string; problem?: string };

const GET = "You'd get about";

function describe(asset: Asset, source: Source, amount: string | null, status: Quote["status"]): Words {
  if (asset.id === source.id) return { label: "Nothing to swap", words: "You already have " + asset.code };
  if (asset.access === "issuer") return { label: "Sold by the issuer only", words: asset.code };
  if (!amount) return { label: GET, words: "—", problem: "Type an amount above zero." };
  if (status === "error") return { label: GET, words: "—", problem: "Couldn't get a price." };
  if (asset.access === "venue") return { label: "Not available right now", words: asset.code + " stock token" };
  return { label: "Not available at this amount", words: "No sellers right now" };
}

function Received({ asset, source, amount, route }: { asset: Asset; source: Source; amount: string; route: SwapRoute }) {
  const { width } = useWindowDimensions();
  const quoted = formatTokens(route.out, source.dollar ? Number(amount) / route.out : null, locale());
  if (asset.unit) return <Txt size={fluid(width, 0.066, 24, 30)} weight="medium" track={-0.05}>{inWords(asset, quoted.text)}</Txt>;
  const size = fluid(width, 0.08, 30, 40);
  return (
    <Txt size={size} weight="medium" track={-0.05} accessibilityLabel={(quoted.label ?? quoted.text) + " " + asset.code}>
      {quoted.text} <Txt size={size * 0.56} weight="medium" track={-0.03} tone={color.soft}>{asset.code}</Txt>
    </Txt>
  );
}

export function Answer({ asset }: { asset: Asset }) {
  const { network, source, amount, amountTyped } = useSession();
  const { width } = useWindowDimensions();
  const quote = useQuote({ network, source, target: asset, amount, typed: amountTyped });
  const received = quote.route && amount ? <Received asset={asset} source={source} amount={amount} route={quote.route} /> : null;
  const said = received || quote.status === "loading" ? { label: GET, words: "" } : describe(asset, source, amount, quote.status);
  const site = "https://" + asset.domain;
  const issuerOnly = asset.access === "issuer";

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Coin of={asset} size={64} />
        <View style={styles.main} accessibilityLiveRegion="polite">
          <Txt size={15} weight="medium" tone={color.muted}>{said.label}</Txt>
          {received ?? (said.words
            ? <Txt size={fluid(width, 0.066, 24, 30)} weight="medium" track={-0.05}>{said.words}</Txt>
            : <Bone style={styles.bone} />)}
          {said.problem && <Txt size={15} tone={color.bad}>{said.problem}</Txt>}
        </View>
      </View>
      <View style={styles.foot}>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(site)} style={({ pressed }) => [styles.trust, pressed && styles.pressed]}>
          <Icon name="verified" size={18} tint={color.good} />
          <Txt size={14} weight="medium" numberOfLines={1} style={styles.domain}>Issued by {asset.domain.replace(/^www\./, "")}</Txt>
        </Pressable>
        {quote.status === "error"
          ? <SmallButton label="Try again" strong onPress={quote.reload} />
          : quote.status !== "idle" && <SmallButton label="Refresh" onPress={quote.reload} />}
      </View>
      <Pressable
        accessibilityRole="button" accessibilityState={{ disabled: !issuerOnly }} disabled={!issuerOnly} onPress={() => Linking.openURL(site)}
        style={({ pressed }) => [styles.cta, !issuerOnly && styles.off, pressed && styles.pressed]}
      >
        <Txt size={19} weight="medium" track={-0.02} tone={color.surface}>{issuerOnly ? "Go to the issuer" : "Wallet comes next"}</Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16, padding: 22, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: shadow.card },
  head: { flexDirection: "row", alignItems: "center", gap: 18 },
  main: { flex: 1, gap: 2 },
  bone: { width: "90%", maxWidth: 190, height: 34, marginTop: 4 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  trust: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingLeft: 9, paddingRight: 12, borderRadius: radius.full, backgroundColor: color.tint },
  domain: { flexShrink: 1 },
  cta: { minHeight: 60, alignItems: "center", justifyContent: "center", borderRadius: radius.full, backgroundColor: color.ink },
  off: { opacity: 0.45 },
  pressed: { opacity: 0.7 }
});
