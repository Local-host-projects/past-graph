import type { Metadata } from "next";
import "./livedoc.css";

export const metadata: Metadata = {
  title: "Live Documents — Past Graph",
  description:
    "Stateful Live Documents: working models whose explanations are planned from the model state. Move controls, test claims, work backwards and attach notes.",
};

export default function LiveDocumentLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
