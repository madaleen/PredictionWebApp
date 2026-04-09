import { createFileRoute } from "@tanstack/react-router";
import { ProfileView } from "@/components/profile-view";

export const Route = createFileRoute("/profile/$id")({
  validateSearch: (search: Record<string, unknown>) => ({
    from: search.from === "leaderboard" ? "leaderboard" : "",
    page: typeof search.page === "number" ? search.page : Number(search.page) || 1,
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();

  return (
    <ProfileView
      userId={id}
      onBack={
        search.from === "leaderboard"
          ? {
              to: "/leaderboard",
              search: {
                page: search.page,
                q: search.q,
              },
            }
          : undefined
      }
    />
  );
}
