import { useList } from "@/components/shared/hooks/useList";
import LoadError from "@/components/ui/LoadError";
import BrewingLoader from "@/components/ui/BrewingLoader";
import ActivityItem from "@/components/web/activities/ActivityItem";
import { activitiesApi } from "@/lib/client/activities/activities.api";
import { httpErrorMessage } from "@/lib/utils";
import { useState } from "react";
import DateTile from "./DateTile";

type Props = {
  amount: number;
  locale: string;
};

export default function UpcomingActivities({ amount, locale }: Props) {
  const [initialFilters] = useState(() => ({
    fromDate: new Date(),
    pageSize: amount,
  }));
  const {
    items: activities,
    loading,
    error,
    refetch,
  } = useList(activitiesApi, { initialFilters });

  if (loading)
    return <BrewingLoader size="fill">Activiteiten laden…</BrewingLoader>;
  if (error != null)
    return (
      <LoadError
        size="fill"
        message={httpErrorMessage(error, "Activiteiten laden mislukt.")}
        onRetry={refetch}
      />
    );
  if (activities.length === 0) return <p>Geen activiteiten gepland.</p>;
  return activities.map((activity) => (
    <article key={activity.id}>
      <DateTile date={activity.occursAt} locale={locale} />
      <div>
        <ActivityItem activity={activity} locale={locale} />
      </div>
    </article>
  ));
}
