import { redirect } from "next/navigation";

export default async function WatchRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/listen/${encodeURIComponent(decodeURIComponent(id))}`);
}
