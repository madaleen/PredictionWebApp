import { createFileRoute } from "@tanstack/react-router";
import { ProfileView } from "@/components/profile-view";

export const Route = createFileRoute("/profile/$id")({
  validateSearch: (search: Record<string, unknown>) => ({
    from: typeof search.from === "string" ? search.from : "",
    page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();

  let onBack: import("@/components/profile-view").ProfileBackTarget | undefined = undefined;
  if (search.from === "leaderboard") {
    onBack = {
      to: "/leaderboard" as "/leaderboard",
      search: {
        page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
        q: typeof search.q === "string" ? search.q : "",
      },
    };
  }
  return (
    <ProfileView
      userId={id}
      onBack={onBack}
    />
  );
}
