import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Feed — Past Graph",
  description:
    "Multi-step trails, animated stories and live 3D reactions now ride the regular ranked Graph feed.",
};

/** The separate step room is retired: all step/story/3D content lives in /feed. */
export default function Page() {
  redirect("/feed");
}
