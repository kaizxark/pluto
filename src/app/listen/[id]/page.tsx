import ListenRouteClient from "@/components/ListenRouteClient";

export default async function ListenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ListenRouteClient id={decodeURIComponent(id)} />;
}
