import { createFileRoute } from "@tanstack/react-router";
import { ProfileView } from "@/components/profile-view";

function ProfilePage() {
  return <ProfileView />;
}

export const Route = createFileRoute("/profile/")({
  component: ProfilePage,
});
