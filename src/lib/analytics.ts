type AnalyticsEvent = {
  name: string;
  properties?: Record<string, string | number | boolean | undefined>;
  timestamp: string;
};

const storageKey = "nort-plan-builder-events";

type AnalyticsWindow = typeof window & {
  dataLayer?: unknown[];
  gtag?: (type: "event", eventName: string, params?: Record<string, unknown>) => void;
  clarity?: (type: "event", eventName: string) => void;
};

export function trackEvent(
  name: string,
  properties?: Record<string, string | number | boolean | undefined>,
) {
  const event: AnalyticsEvent = {
    name,
    properties,
    timestamp: new Date().toISOString(),
  };

  try {
    const existing = JSON.parse(localStorage.getItem(storageKey) ?? "[]") as AnalyticsEvent[];
    localStorage.setItem(storageKey, JSON.stringify([...existing.slice(-49), event]));
  } catch {
    // Tracking must never break the workout when storage is unavailable.
  }

  if (typeof window !== "undefined") {
    const analyticsWindow = window as AnalyticsWindow;
    window.dispatchEvent(new CustomEvent("nort_analytics_event", { detail: event }));

    analyticsWindow.dataLayer = analyticsWindow.dataLayer ?? [];
    analyticsWindow.dataLayer.push({
      event: name,
      tool: "workout_planner",
      ...properties,
      timestamp: event.timestamp,
    });

    analyticsWindow.gtag?.("event", name, {
      tool: "workout_planner",
      ...properties,
    });

    analyticsWindow.clarity?.("event", name);
  }
}

const attributionStorageKey = "nort-tool-attribution-v1";

export function getAttributionFields(): Record<string, string> {
  const fields: Record<string, string> = {};
  try {
    const params = new URLSearchParams(window.location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach((key) => {
      const value = params.get(key);
      if (value) fields[key] = value;
    });
    if (document.referrer) fields.referrer = document.referrer;

    const stored = localStorage.getItem(attributionStorageKey);
    const storedFields = stored ? (JSON.parse(stored) as Record<string, string>) : {};
    const merged = { ...storedFields, ...fields };
    localStorage.setItem(attributionStorageKey, JSON.stringify(merged));
    return merged;
  } catch {
    return fields;
  }
}

/**
 * Apply URL with tool + video attribution so applications can be traced back
 * to the exact tool and video that sent the click.
 */
export function buildApplyUrl(tool: string, baseUrl = "https://go.nort.vip/apply/"): string {
  try {
    const url = new URL(baseUrl);
    const attribution = getAttributionFields();

    url.searchParams.set("src", tool);
    url.searchParams.set("utm_source", "lead_magnet");
    url.searchParams.set("utm_medium", "tool_cta");
    url.searchParams.set("utm_campaign", tool);
    if (attribution.utm_content) url.searchParams.set("utm_content", attribution.utm_content);

    Object.entries(attribution).forEach(([key, value]) => {
      if (!value) return;
      if (key.startsWith("utm_")) url.searchParams.set(`original_${key}`, String(value).slice(0, 120));
      if (key === "referrer") url.searchParams.set("original_referrer", String(value).slice(0, 200));
    });

    return url.toString();
  } catch {
    return baseUrl;
  }
}
