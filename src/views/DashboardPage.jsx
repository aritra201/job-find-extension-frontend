import { useAuth } from "../state/useAuth";
import { getDashboardWelcomeLine } from "../utils/dashboardWelcome";
import { OnboardingReadinessCard } from "../ui/OnboardingReadinessCard";
import { AppliedJobsGraphCard, SavedJobsGraphCard } from "../ui/SavedJobsGraphCard";

export function DashboardPage() {
  const { user } = useAuth();
  const welcomeLine = getDashboardWelcomeLine(user);

  return (
    <section className="section-stack">
      <article className="hero-panel hero-panel-rich">
        <p className="eyebrow">MVP Dashboard</p>
        <h2>{welcomeLine}</h2>
      </article>

      <OnboardingReadinessCard />

      <SavedJobsGraphCard />
      <AppliedJobsGraphCard />
    </section>
  );
}