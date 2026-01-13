import { useState } from "react";
import { JobGroup, Element } from "../api/elements";
import "./JobGroup.css";

interface JobGroupProps {
  jobGroup: JobGroup;
}

export default function JobGroupComponent({ jobGroup }: JobGroupProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "#27ae60";
      case "RUNNING":
        return "#3498db";
      case "FAILED":
        return "#e74c3c";
      case "PENDING":
        return "#f39c12";
      default:
        return "#7f8c8d";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="job-group">
      <div
        className="job-group-header"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="job-group-header-left">
          <span
            className="job-status-badge"
            style={{ backgroundColor: getStatusColor(jobGroup.status) }}
          >
            {jobGroup.status}
          </span>
          <div className="job-group-info">
            <span className="job-date">
              {formatDate(jobGroup.startedAt)}
            </span>
            {jobGroup.completedAt && (
              <span className="job-completed">
                - Completed: {formatDate(jobGroup.completedAt)}
              </span>
            )}
          </div>
        </div>
        <div className="job-group-header-right">
          <span className="job-elements-count">
            {jobGroup.elementsCount} elements
          </span>
          <span className="job-expand-icon">{isExpanded ? "−" : "+"}</span>
        </div>
      </div>

      {isExpanded && (
        <div className="job-group-content">
          {jobGroup.elements.length === 0 ? (
            <div className="job-empty-state">No elements found for this job</div>
          ) : (
            <table className="job-elements-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Price</th>
                  <th>Location</th>
                  <th>Scraped At</th>
                  <th>Link</th>
                </tr>
              </thead>
              <tbody>
                {jobGroup.elements.map((element: Element) => (
                  <tr key={element.id}>
                    <td className="title-cell">{element.title}</td>
                    <td className="price-cell">
                      {element.price !== null && element.price !== undefined
                        ? `$${element.price.toFixed(2)}`
                        : "N/A"}
                    </td>
                    <td className="location-cell">
                      {element.location || "N/A"}
                    </td>
                    <td className="date-cell">
                      {new Date(element.scrapedAt).toLocaleString()}
                    </td>
                    <td className="link-cell">
                      <a
                        href={element.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="external-link"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
