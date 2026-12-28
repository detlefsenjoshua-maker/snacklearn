import { DailyGoal } from "@/components/dashboard/DailyGoal";
import { ProgressOverview } from "@/components/dashboard/ProgressOverview";
import { DueReviews } from "@/components/dashboard/DueReviews";
import { UpcomingEvents } from "@/components/dashboard/UpcomingEvents";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Hallo! 👋 Bereit für deine BWL-Häppchen?
        </h1>
        <p className="mt-1 text-zinc-500">
          Hier ist dein Lern-Überblick für heute.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DailyGoal />
        <ProgressOverview />
        <DueReviews />
        <UpcomingEvents />
      </div>
    </div>
  );
}
