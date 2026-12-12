import type { Metadata } from "next";
import MirrorLab from "@/components/mirror/MirrorLab";

export const metadata: Metadata = {
  title: "Mirror — Past Graph",
  description:
    "An artifact and its prose explaining each other: change the shot and the readout settles; edit a sentence and it is checked as a claim.",
};

export default function MirrorPage() {
  return <MirrorLab />;
}
