import useSWR from "swr";
import { fetchElementsGroupedByJob, Element, JobGroup } from "../api/elements";
import LoadingSpinner from "./LoadingSpinner";
import ErrorBoundary from "./ErrorBoundary";
import JobGroupComponent from "./JobGroup";
import "./ElementsTable.css";

interface ElementsTableProps {
  jobElements?: Element[];
}

export default function ElementsTable({
  jobElements = [],
}: ElementsTableProps) {
  const groupedFetcher = async () => {
    try {
      const result = await fetchElementsGroupedByJob();
      if (!result || !Array.isArray(result)) {
        return [];
      }
      return result;
    } catch (err) {
      console.error("Error fetching grouped elements:", err);
      return [];
    }
  };

  const {
    data: groupedData,
    isLoading,
    error,
    mutate,
  } = useSWR("/elements-grouped", groupedFetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    onError: (err) => {
      console.error("SWR error:", err);
    },
  });

  if (jobElements.length > 0) {
    const activeJobGroup: JobGroup = {
      jobId: "active",
      status: "RUNNING",
      startedAt: new Date().toISOString(),
      completedAt: null,
      elementsCount: jobElements.length,
      elements: jobElements,
    };

    return (
      <div className="elements-container">
        <JobGroupComponent jobGroup={activeJobGroup} />
        {groupedData && groupedData.length > 0 && (
          <div className="previous-jobs">
            <h2>Previous Jobs</h2>
            {groupedData.map((jobGroup) => (
              <JobGroupComponent key={jobGroup.jobId} jobGroup={jobGroup} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return <ErrorBoundary error={error} onRetry={() => mutate()} />;
  }

  if (!groupedData || groupedData.length === 0) {
    return (
      <div className="empty-state">
        <p>No elements found. Start scraping to see results.</p>
      </div>
    );
  }

  return (
    <div className="elements-container">
      {groupedData.map((jobGroup) => (
        <JobGroupComponent key={jobGroup.jobId} jobGroup={jobGroup} />
      ))}
    </div>
  );
}
