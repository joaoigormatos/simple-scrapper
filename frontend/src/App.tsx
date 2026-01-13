import { useState } from "react";
import ScrapingTrigger from "./components/ScrapingTrigger";
import ElementsTable from "./components/ElementsTable";
import { Element } from "./api/elements";
import "./App.css";

function App() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [jobElements, setJobElements] = useState<Element[]>([]);

  const handleScrapingComplete = () => {
    setRefreshKey((prev) => prev + 1);
    setJobElements([]);
  };

  const handleElementsUpdate = (elements: Element[]) => {
    setJobElements(elements);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Web Scraper</h1>
        <ScrapingTrigger
          onComplete={handleScrapingComplete}
          onElementsUpdate={handleElementsUpdate}
        />
      </header>
      <main className="app-main">
        <ElementsTable key={refreshKey} jobElements={jobElements} />
      </main>
    </div>
  );
}

export default App;
