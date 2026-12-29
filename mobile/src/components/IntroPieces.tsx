import { IntroPiece } from "@/components/IntroPiece";
import type { Stage } from "@/lib/introMotion";
import type { Piece } from "@/lib/introScenes";

export function IntroPieces({ pieces, stage }: { pieces: Piece[]; stage: Stage }) {
  return pieces.map((piece, index) => <IntroPiece key={index} piece={piece} stage={stage} />);
}
