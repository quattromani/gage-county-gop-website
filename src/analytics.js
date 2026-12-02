(() => {
  const settings = document.currentScript.dataset;
  // Keep local development and the historical reference publication untracked.
  if (location.protocol !== "https:" || location.hostname !== settings.productionHost) return;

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
