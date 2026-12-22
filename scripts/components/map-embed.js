  const parcelScale = 88;
  const embedded = window.self !== window.top;
  const notice = byId('mapNotice');
  if (embedded) {
    document.documentElement.classList.add('embedded');
    // Same-origin guide uses the workspace control above the map. No address messaging.
    const host = window.frameElement?.ownerDocument.getElementById('guide-address');
    if (host) host.replaceChildren(finder);
  }
  // A fixed card inside the map can be below the parent page's fold.
  function revealResult(panel) {
    const frame = window.frameElement;
    if (!frame) return;
    const bounds = frame.getBoundingClientRect();
    if (bounds.top + panel.getBoundingClientRect().bottom > window.parent.innerHeight ||
        bounds.bottom < panel.offsetHeight + 100) {
      frame.scrollIntoView({block:'end',behavior:'instant'});
    }
  }

  let loadingParcels = false;
  function parcelDataReady() {
    if (typeof detail !== 'undefined') return true;
    if (loadingParcels) return false;
    loadingParcels = true;
    const script = document.createElement('script');
    notice.textContent = 'Loading parcel outlines…';
    notice.hidden = false;
    script.src = 'data/detail.js';
    script.onerror = () => {
      loadingParcels = false;
      controls.parcels.checked = false;
      notice.textContent = 'Outlines unavailable. Turn on Parcel outlines to retry.';
      setTimeout(()=>{ if (!loadingParcels) notice.hidden=true; }, 6000);
      drawSoon();
    };
    script.onload = () => {
      if (typeof detail === 'undefined') return script.onerror();
      notice.hidden = true;
      drawSoon();
    };
    document.head.append(script);
    return false;
  }
