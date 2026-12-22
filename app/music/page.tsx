import type { Metadata } from "next";
import MusicRoom from "@/components/MusicRoom";

export const metadata: Metadata = {
  title: "The Music Room · Past Graph",
  description:
    "Forty-three local MP3 recordings: 30 classical piano pieces and 13 slow jazz backings. Playback is always opt-in; licence notes are shown per track.",
  robots: { index: true, follow: true },
};

export default function MusicPage() {
  return <MusicRoom />;
}
