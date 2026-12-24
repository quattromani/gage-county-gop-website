(() => {
  const root = document.querySelector("#local-boards");
  if (!root) return;
  const controls = root.querySelector("[data-board-controls]");
  const select = controls.querySelector("select");
  const radios = [...controls.querySelectorAll("input")];
  const profiles = [...root.querySelectorAll(".board-profile")];
  const options = [...select.options];
  const byId = new Map(profiles.map(p => [p.id,p]));
  const selected = new Map();
  const byNumber = new Map(profiles.filter(p => p.dataset.school).map(p => [p.dataset.school,p]));
  const first = kind => profiles.find(p => p.dataset.kind === kind);
  // The old school directory lands on the school picker; without scripts its
  // fragment points to the school list in the complete board index.
  const targetBoard = id => id === "school-boards" ? first("school")
    : byId.get(id) || document.getElementById(id)?.closest(".board-profile");
  const label = {school:"School district", village:"Village", township:"Township"};

  function show(profile) {
    const kind = profile.dataset.kind;
    selected.set(kind, profile);
    if (select.dataset.kind !== kind) {
      select.replaceChildren(...options.filter(option => byId.get(option.value).dataset.kind === kind));
      select.dataset.kind = kind;
      controls.querySelector("[data-place-picker]").hidden = select.options.length <= 1;
      controls.querySelector("[data-board-label]").textContent = label[kind] || "Board";
      radios.find(radio => radio.value === kind).checked = true;
    }
    select.value = profile.id;
    for (const item of profiles) item.hidden = item !== profile;
    controls.querySelector("[role=status]").textContent = profile.querySelector("h3").textContent + " selected";
  }

  function choose(profile) {
    show(profile);
    history.replaceState(null, "", "#" + profile.id);
  }
  for (const radio of radios) radio.addEventListener("change", () => choose(selected.get(radio.value) || first(radio.value)));
  select.addEventListener("change", () => choose(byId.get(select.value)));
  controls.hidden = false;
  root.querySelector("[data-board-index]").hidden = true;

  // A board link should reveal its controls too, including on a small screen.
  function follow(id) {
    const profile = targetBoard(id);
    if (!profile) return;
    show(profile);
    const row = profile.id !== id && id !== "school-boards" ? document.getElementById(id) : null;
    (row || root.querySelector("#boards-heading")).focus({preventScroll:true});
    (row || root).scrollIntoView({block:row ? "center" : "start",behavior:"instant"});
  }
  const route = () => follow(location.hash.slice(1));
  show(targetBoard(location.hash.slice(1)) || first("county"));
  window.addEventListener("hashchange", route);
  window.addEventListener("pageshow", route);
  function navigate(event, id) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    follow(id);
  }
  document.addEventListener("click", event => {
    const id = event.target.closest('a[href^="#"]')?.hash.slice(1);
    if (id && targetBoard(id)) navigate(event,id);
  });

  // Add one site-specific link without editing the shared map export. Only
  // inspect the district identifier in the result, never the address.
  const frame = document.querySelector("#government-map iframe");
  let observer;
  function connect() {
    observer?.disconnect();
    const result = frame?.contentDocument?.getElementById("selected");
    if (!result) return;
    function addBoardLink() {
      const district = [...result.querySelectorAll("div > a:first-child")].find(a => a.textContent.startsWith("School district "));
      const profile = byNumber.get(district?.textContent.slice("School district ".length));
      if (!profile || result.querySelector("[data-board-link]")) return;
      const a = result.ownerDocument.createElement("a");
      a.dataset.boardLink = "";
      a.href = "../government.html#" + profile.id;
      a.target = "_parent";
      a.textContent = "View school board →";
      a.addEventListener("click", event => navigate(event,profile.id));
      district.parentElement.append(a);
    }
    observer = new MutationObserver(addBoardLink);
    observer.observe(result, {childList:true});
    addBoardLink();
  }
  frame?.addEventListener("load",connect);
  connect();
})();
