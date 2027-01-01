import { useEffect, useState } from "react";

export default function usePersistedDashboardTab(dashboardKey, userId, validTabs) {
  const storageKey = `eternia:dashboard-tab:${dashboardKey}:${userId || "unknown"}`;
  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = sessionStorage.getItem(storageKey);
    return validTabs.has(savedTab) ? savedTab : "overview";
  });

  useEffect(() => {
    if (validTabs.has(activeTab)) {
      sessionStorage.setItem(storageKey, activeTab);
    }
  }, [activeTab, storageKey, validTabs]);

  return [activeTab, setActiveTab];
}
