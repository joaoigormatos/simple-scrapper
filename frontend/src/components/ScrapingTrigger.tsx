import { useState } from "react";
import { mutate } from "swr";
import {
  triggerScraping,
  getJobStatus,
  TriggerScrapingRequest,
} from "../api/scraping";
import "./ScrapingTrigger.css";

interface ScrapingTriggerProps {
  onComplete?: () => void;
  onElementsUpdate?: (elements: any[]) => void;
}

export default function ScrapingTrigger({
  onComplete,
  onElementsUpdate,
}: ScrapingTriggerProps) {
  const [isPolling, setIsPolling] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [url, setUrl] = useState("");

  const pollJobStatus = async (jobId: string) => {
    const maxAttempts = 300;
    let attempts = 0;

    const interval = setInterval(async () => {
      attempts++;

      try {
        const jobStatus = await getJobStatus(jobId);

        if (jobStatus.elements && onElementsUpdate) {
          onElementsUpdate(jobStatus.elements);
        }

        if (
          jobStatus.job.status === "COMPLETED" ||
          jobStatus.job.status === "FAILED"
        ) {
          clearInterval(interval);
          setIsPolling(false);
          mutate("/elements");
          if (onComplete) {
            onComplete();
          }
        }

        if (attempts >= maxAttempts) {
          clearInterval(interval);
          setIsPolling(false);
        }
      } catch (error) {
        console.error("Failed to poll job status:", error);
        clearInterval(interval);
        setIsPolling(false);
      }
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!url.trim()) {
      return;
    }

    const scrapingConfig: TriggerScrapingRequest = {
      url: url.trim(),
      maxPages: 10,
      scrollDelay: 2000,
      timeout: 30000,
    };

    setShowModal(false);
    setIsLoading(true);
    try {
      const result = await triggerScraping(scrapingConfig);
      setIsPolling(true);
      await pollJobStatus(result.jobId);
    } catch (error) {
      console.error("Failed to trigger scraping:", error);
      alert("Failed to start scraping. Please check the URL and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = () => {
    setShowModal(true);
    setUrl("");
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setUrl("");
  };

  const isButtonLoading = isLoading || isPolling;

  return (
    <>
      <button
        className="trigger-button"
        onClick={handleOpenModal}
        disabled={isButtonLoading}
      >
        {isButtonLoading ? "Scraping..." : "Start Scraping"}
      </button>

      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Configure Scraping</h2>
              <button className="modal-close" onClick={handleCloseModal}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="scraping-form">
              <div className="form-group">
                <label htmlFor="url">URL to Scrape</label>
                <input
                  id="url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  required
                  autoFocus
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                <button type="submit" className="submit-button">
                  Start Scraping
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
