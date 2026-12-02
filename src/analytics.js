(() => {
  const settings = document.currentScript.dataset;
  const preferenceKey = "gage-gop-optional-analytics";
  const disabledKey = "ga-disable-" + settings.measurementId;
  const privacySignal = window.navigator?.globalPrivacyControl === true;
  let preference;
  let storageAvailable = true;
  try {
    preference = window.localStorage.getItem(preferenceKey);
  } catch {
    storageAvailable = false;
  }
  const enabled = storageAvailable && !privacySignal && preference !== "off";
  window[disabledKey] = !enabled;

  for (const control of document.querySelectorAll("[data-analytics-choice]")) {
    const labels = JSON.parse(control.dataset.analyticsChoice);
    const status = control.querySelector("[data-analytics-status]");
    const button = control.querySelector("[data-analytics-toggle]");
    status.textContent = privacySignal ? labels.signal : !storageAvailable ? labels.unavailable : enabled ? labels.on : labels.off;
    button.textContent = enabled ? labels.turnOff : labels.turnOn;
    button.hidden = false;
    button.disabled = privacySignal || !storageAvailable;
    button.addEventListener("click", () => {
      try {
        window.localStorage.setItem(preferenceKey, enabled ? "off" : "on");
        window[disabledKey] = enabled;
        location.reload();
      } catch {
        window[disabledKey] = true;
        status.textContent = labels.saveError;
        button.disabled = true;
      }
    });
  }
  // A choice in another tab also applies to this tab.
  window.addEventListener?.("storage", (event) => {
    if (event.key === preferenceKey || event.key === null) {
      if (event.newValue === "off" || event.key === null) window[disabledKey] = true;
      location.reload();
    }
  });
  // Keep local development and the historical reference publication untracked.
  if (!enabled || location.protocol !== "https:" || location.hostname !== settings.productionHost) return;

  const cleanUrl = (value) => {
    try {
      const url = new URL(value);
      return url.origin + url.pathname;
    } catch {
      return "";
    }
  };
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  // Queue privacy settings before Google's container loads. Never read form fields.
  window.gtag("set", {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: cleanUrl(location.href),
    page_referrer: cleanUrl(document.referrer),
  });
  window.gtag("js", new Date());
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtm.js?id=" + settings.containerId;
  document.head.appendChild(tag);
})();
