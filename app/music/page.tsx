import type { Metadata } from "next";
import MusicRoom from "@/components/MusicRoom";

export const metadata: Metadata = {
  title: "The Music Room · Past Graph",
  description:
    "Forty locally generated study scores: rooms, public-domain classical motifs, ragtime studies and deep-work moods. Playback is always opt-in.",
  robots: { index: true, follow: true },
};

export default function MusicPage() {
  return <MusicRoom />;
}
