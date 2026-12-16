import { redirect } from "next/navigation";

/** Old Mirror links keep working; the surface is now Live Document. */
export default function MirrorPage() {
  redirect("/live-document");
}
