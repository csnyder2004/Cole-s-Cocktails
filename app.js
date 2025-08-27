(function () {
  const API = "https://www.thecocktaildb.com/api/json/v1/1/";

  // -------- Element helpers --------
  const el = (sel, root = document) => root.querySelector(sel);
  const els = (sel, root = document) => [...root.querySelectorAll(sel)];

  // -------- DOM refs --------
  const results = el("#results");
  const empty = el("#empty");
  const loading = el("#loading");
  const resultCount = el("#resultCount");
  const favCount = el("#favCount");

  const searchInput = el("#q");
  const ingredientSel = el("#ingredient");
  const categorySel = el("#category");
  const alcoholicSel = el("#alcoholic");
  const glassSel = el("#glass");
  const randomBtn = el("#randomBtn");
  const resetBtn = el("#resetBtn");

  const modal = el("#modal");
  const closeModalBtn = el("#closeModal");
  const modalFavBtn = el("#modalFav");
  const mTitle = el("#recipeTitle");
  const mImg = el("#recipeImg");
  const mMeta = el("#recipeMeta");
  const mIngr = el("#ingredients");
  const mInstr = el("#instructions");

  // Hero collage
  const hero = document.getElementById("hero");
  const heroGrid = document.getElementById("heroGrid");

  // --- Favorites view refs ---
  const favSection = document.getElementById("favorites");
  const favGrid = document.getElementById("favResults");
  const favEmpty = document.getElementById("favEmpty");
  const viewFavsBtn = document.getElementById("viewFavs");
  const closeFavsBtn = document.getElementById("closeFavs");
  const mainSection = document.querySelector("main.main");

  // -------- Favorites --------
  const favKey = "cocktail-favorites-v1";
  let favorites = loadFavorites();
  let currentDetail = null; // last opened detail drink
  favCount.textContent = favorites.length;

  function loadFavorites() {
    try {
      return JSON.parse(localStorage.getItem(favKey) || "[]");
    } catch {
      return [];
    }
  }
  function saveFavorites() {
    localStorage.setItem(favKey, JSON.stringify(favorites));
    favCount.textContent = favorites.length;
  }
  function isFav(id) {
    return favorites.some((d) => d.idDrink === id);
  }
  function toggleFav(drink) {
    if (!drink?.idDrink) return;
    if (isFav(drink.idDrink)) {
      favorites = favorites.filter((d) => d.idDrink !== drink.idDrink);
    } else {
      favorites.push({
        idDrink: drink.idDrink,
        strDrink: drink.strDrink,
        strDrinkThumb: drink.strDrinkThumb,
        strAlcoholic: drink.strAlcoholic || "",
        strCategory: drink.strCategory || "",
      });
    }
    saveFavorites();
    // Update any heart buttons currently in view
    els(`[data-fav="${drink.idDrink}"]`).forEach((btn) => {
      const pressed = isFav(drink.idDrink);
      btn.setAttribute("aria-pressed", pressed ? "true" : "false");
      btn.title = pressed ? "Remove favorite" : "Add favorite";
      btn.textContent = pressed ? "❤️" : "🤍";
    });
    // Update modal button if open
    if (currentDetail && currentDetail.idDrink === drink.idDrink) {
      const pressed = isFav(drink.idDrink);
      modalFavBtn.setAttribute("aria-pressed", pressed);
      modalFavBtn.textContent = pressed ? "❤️" : "🤍";
    }
    // If Favorites page is visible, refresh it
    if (favSection && !favSection.hidden) {
      renderFavorites();
    }
  }

  // -------- API --------
  async function fetchJSON(path) {
    const res = await fetch(API + path);
    if (!res.ok) throw new Error("Network error");
    return res.json();
  }

  // -------- Filters population --------
  async function populateFilters() {
    await Promise.all([
      fetchJSON("list.php?i=list").then((d) =>
        fillSelect(ingredientSel, d.drinks?.map((x) => x.strIngredient1))
      ),
      fetchJSON("list.php?c=list").then((d) =>
        fillSelect(categorySel, d.drinks?.map((x) => x.strCategory))
      ),
      fetchJSON("list.php?a=list").then((d) =>
        fillSelect(alcoholicSel, d.drinks?.map((x) => x.strAlcoholic))
      ),
      fetchJSON("list.php?g=list").then((d) =>
        fillSelect(glassSel, d.drinks?.map((x) => x.strGlass))
      ),
    ]).catch(console.error);
  }
  function fillSelect(select, items) {
    const frag = document.createDocumentFragment();
    (items || [])
      .sort((a, b) => a.localeCompare(b))
      .forEach((val) => {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = val;
        frag.appendChild(opt);
      });
    select.appendChild(frag);
  }

  // -------- UI helpers --------
  function setLoading(v) {
    loading.style.display = v ? "block" : "none";
  }
  function showEmpty(v) {
    empty.hidden = !v;
  }

  // -------- Cards rendering --------
  function renderCards(drinks) {
    results.innerHTML = "";
    if (!drinks || drinks.length === 0) {
      resultCount.textContent = "0 results";
      showEmpty(true);
      return;
    }
    showEmpty(false);
    resultCount.textContent = `${drinks.length} result${
      drinks.length === 1 ? "" : "s"
    }`;

    const frag = document.createDocumentFragment();
    drinks.forEach((drink) => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `
        <img class="thumb" loading="lazy" decoding="async"
             src="${(drink.strDrinkThumb || "").replace("/preview", "")}"
             alt="${escapeHtml(drink.strDrink || "")}">
        <div class="card-body">
          <h3 class="title">${escapeHtml(drink.strDrink || "Unnamed")}</h3>
          <div class="tags">
            ${
              drink.strCategory
                ? `<span class="tag">${escapeHtml(drink.strCategory)}</span>`
                : ""
            }
            ${
              drink.strAlcoholic
                ? `<span class="tag">${escapeHtml(drink.strAlcoholic)}</span>`
                : ""
            }
            ${
              drink.strGlass
                ? `<span class="tag">${escapeHtml(drink.strGlass)}</span>`
                : ""
            }
          </div>
          <div class="actions">
            <button class="btn-ghost" data-open="${
              drink.idDrink
            }" title="View recipe">📖 Recipe</button>
            <button class="icon-btn" data-fav="${drink.idDrink}" aria-pressed="${isFav(
        drink.idDrink
      )}" title="${
        isFav(drink.idDrink) ? "Remove favorite" : "Add favorite"
      }">${isFav(drink.idDrink) ? "❤️" : "🤍"}</button>
          </div>
        </div>
      `;
      frag.appendChild(card);
    });
    results.appendChild(frag);
  }

  // --- Render Favorites grid ---
  function renderFavorites() {
    if (!favSection) return;
    favGrid.innerHTML = "";
    if (!favorites.length) {
      favEmpty.hidden = false;
      return;
    }
    favEmpty.hidden = true;

    const frag = document.createDocumentFragment();
    favorites.forEach(drink => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `
        <img class="thumb" loading="lazy" src="${(drink.strDrinkThumb||"").replace("/preview","")}" alt="${escapeHtml(drink.strDrink||"")}">
        <div class="card-body">
          <h3 class="title">${escapeHtml(drink.strDrink||"Unnamed")}</h3>
          <div class="tags">
            ${drink.strCategory?`<span class="tag">${escapeHtml(drink.strCategory)}</span>`:""}
            ${drink.strAlcoholic?`<span class="tag">${escapeHtml(drink.strAlcoholic)}</span>`:""}
          </div>
          <div class="actions">
            <button class="btn-ghost" data-open="${drink.idDrink}" title="View recipe">📖 Recipe</button>
            <button class="icon-btn" data-fav="${drink.idDrink}" aria-pressed="true" title="Remove favorite">❤️</button>
          </div>
        </div>
      `;
      frag.appendChild(card);
    });
    favGrid.appendChild(frag);
  }

  // -------- Search & filter (with hero blur integration) --------
  async function searchAndFilter() {
    const name = searchInput.value.trim();
    const ing = ingredientSel.value;
    const cat = categorySel.value;
    const alc = alcoholicSel.value;
    const glass = glassSel.value;

    // any interaction -> blur hero
    setHeroBlur(true);

    if (!name && !ing && !cat && !alc && !glass) {
      renderCards([]);
      setHeroBlur(false);
      return;
    }

    setLoading(true);
    try {
      const promises = [];
      if (name) {
        promises.push(
          fetchJSON(`search.php?s=${encodeURIComponent(name)}`).then(
            (d) => d.drinks || []
          )
        );
      }
      if (ing) {
        promises.push(
          fetchJSON(`filter.php?i=${encodeURIComponent(ing)}`).then(
            (d) => d.drinks || []
          )
        );
      }
      if (cat) {
        promises.push(
          fetchJSON(`filter.php?c=${encodeURIComponent(cat)}`).then(
            (d) => d.drinks || []
          )
        );
      }
      if (alc) {
        promises.push(
          fetchJSON(`filter.php?a=${encodeURIComponent(alc)}`).then(
            (d) => d.drinks || []
          )
        );
      }
      if (glass) {
        promises.push(
          fetchJSON(`filter.php?g=${encodeURIComponent(glass)}`).then(
            (d) => d.drinks || []
          )
        );
      }

      const lists = await Promise.all(promises);

      // Intersect by idDrink across lists
      let idSet = null;
      const idToBasic = new Map();

      // collect id sets
      lists.forEach((list) => {
        const ids = new Set(list.map((x) => x.idDrink));
        if (idSet === null) idSet = ids;
        else idSet = new Set([...idSet].filter((id) => ids.has(id)));
      });

      // Prefer rich objects when available (search.php?s returns many fields)
      const byIdRich = new Map();
      lists.forEach((list) => {
        list.forEach((item) => {
          idToBasic.set(item.idDrink, item);
          if (Object.keys(item).length > 10) {
            byIdRich.set(item.idDrink, item);
          }
        });
      });

      const finalIds = idSet ? [...idSet] : [];
      const LIMITED = finalIds.slice(0, 60);

      // Enrich minimal items
      const needLookup = LIMITED.filter((id) => !byIdRich.has(id));
      const lookedUp = await Promise.all(
        needLookup.map((id) =>
          fetchJSON(`lookup.php?i=${id}`)
            .then((d) => d.drinks?.[0])
            .catch(() => null)
        )
      );
      lookedUp.filter(Boolean).forEach((dr) => byIdRich.set(dr.idDrink, dr));

      const finalDrinks = LIMITED.map(
        (id) => byIdRich.get(id) || idToBasic.get(id)
      ).filter(Boolean);

      renderCards(finalDrinks);
    } catch (err) {
      console.error(err);
      renderCards([]);
    } finally {
      setLoading(false);
    }
  }

  // -------- Random (Surprise) --------
  async function surprise() {
    setLoading(true);
    try {
      const data = await fetchJSON("random.php");
      const drink = data.drinks?.[0];
      if (drink) renderCards([drink]);
      else renderCards([]);
      setHeroBlur(true); // treat as an active result state
    } catch (e) {
      console.error(e);
      renderCards([]);
    } finally {
      setLoading(false);
    }
  }

  // -------- Detail modal --------
  async function openDetail(id) {
    try {
      const data = await fetchJSON(`lookup.php?i=${encodeURIComponent(id)}`);
      const drink = data.drinks?.[0];
      if (!drink) return;
      currentDetail = drink;

      mTitle.textContent = drink.strDrink || "Cocktail";
      mImg.src = (drink.strDrinkThumb || "").replace("/preview", "");
      mImg.alt = drink.strDrink || "Cocktail photo";

      // Meta chips
      mMeta.innerHTML = "";
      [
        ["Category", drink.strCategory],
        ["Alcoholic", drink.strAlcoholic],
        ["Glass", drink.strGlass],
      ].forEach(([k, v]) => {
        if (v) {
          const span = document.createElement("span");
          span.className = "pill";
          span.textContent = `${k}: ${v}`;
          mMeta.appendChild(span);
        }
      });

      // Ingredients
      mIngr.innerHTML = "";
      getIngredients(drink).forEach(({ ing, measure }) => {
        const li = document.createElement("li");
        li.textContent = measure ? `${ing} — ${measure}` : ing;
        mIngr.appendChild(li);
      });

      // Instructions
      mInstr.textContent =
        drink.strInstructions || drink.strInstructionsEN || "—";

      // Fav state
      const pressed = isFav(drink.idDrink);
      modalFavBtn.setAttribute("aria-pressed", pressed);
      modalFavBtn.textContent = pressed ? "❤️" : "🤍";

      // Show modal
      modal.setAttribute("open", "");
      modal.removeAttribute("aria-hidden");
      trapFocusOpen();
    } catch (e) {
      console.error(e);
    }
  }

  function getIngredients(drink) {
    const list = [];
    for (let i = 1; i <= 15; i++) {
      const ing = drink[`strIngredient${i}`];
      const meas = drink[`strMeasure${i}`];
      if (ing && ing.trim()) {
        list.push({ ing: ing.trim(), measure: (meas || "").trim() });
      }
    }
    return list;
  }

  // -------- Hero collage --------
  async function initHero() {
    if (!hero || !heroGrid) return;
    try {
      // Use a broad category to fetch thumbs quickly
      const data = await fetchJSON("filter.php?c=Cocktail");
      const list = (data.drinks || []).slice(0, 48);
      if (!list.length) return;

      const sizes = ["size-1", "size-2", "size-3", "size-4"];
      const shuffled = list.sort(() => Math.random() - 0.5);

      const frag = document.createDocumentFragment();
      shuffled.forEach((d, i) => {
        const tile = document.createElement("div");
        tile.className = `hero-tile ${sizes[i % sizes.length]}`;
        const img = document.createElement("img");
        img.loading = "lazy";
        img.decoding = "async";
        img.src = (d.strDrinkThumb || "").replace("/preview", "");
        img.alt = d.strDrink || "cocktail";
        tile.appendChild(img);
        frag.appendChild(tile);
      });
      heroGrid.innerHTML = "";
      heroGrid.appendChild(frag);
    } catch (e) {
      console.error("Hero load failed", e);
      hero.style.display = "none";
    }
  }

  function setHeroBlur(active) {
    if (!hero) return;
    hero.classList.toggle("is-blurred", !!active);
  }

  function anyFilterActive() {
    return !!(
      (searchInput.value && searchInput.value.trim()) ||
      ingredientSel.value ||
      categorySel.value ||
      alcoholicSel.value ||
      glassSel.value
    );
  }

  // -------- Modal UX & a11y --------
  closeModalBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.hasAttribute("open")) closeModal();
    if (e.key === "/" && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
  });
  modalFavBtn.addEventListener("click", () => currentDetail && toggleFav(currentDetail));

  let lastFocus = null;
  function trapFocusOpen() {
    lastFocus = document.activeElement;
    closeModalBtn.focus();
  }
  function trapFocusClose() {
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function closeModal() {
    modal.removeAttribute("open");
    modal.setAttribute("aria-hidden", "true");
    trapFocusClose();
  }

  // -------- Events --------
  const debouncedSearch = debounce(searchAndFilter, 300);
  searchInput.addEventListener("input", () => {
    debouncedSearch();
    setHeroBlur(anyFilterActive());
  });
  [ingredientSel, categorySel, alcoholicSel, glassSel].forEach((sel) => {
    sel.addEventListener("change", () => {
      searchAndFilter();
      setHeroBlur(anyFilterActive());
    });
  });
  randomBtn.addEventListener("click", surprise);
  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    [ingredientSel, categorySel, alcoholicSel, glassSel].forEach((s) => (s.value = ""));
    renderCards([]);
    setHeroBlur(anyFilterActive());
  });

  // Results (and Favorites) click handling
  results.addEventListener("click", handleGridClick);
  if (favGrid) favGrid.addEventListener("click", handleGridClick);
  function handleGridClick(e){
    const openBtn = e.target.closest("[data-open]");
    const favBtn = e.target.closest("[data-fav]");
    if (openBtn) {
      openDetail(openBtn.getAttribute("data-open"));
    } else if (favBtn) {
      const id = favBtn.getAttribute("data-fav");
      const card = favBtn.closest(".card");
      const name = el(".title", card)?.textContent || "";
      const img = el(".thumb", card)?.src || "";
      toggleFav({ idDrink: id, strDrink: name, strDrinkThumb: img });
    }
  }

  // Favorites view show/hide
  function showFavorites() {
    if (!favSection || !mainSection) return;
    renderFavorites();
    favSection.hidden = false;
    mainSection.hidden = true;
    setHeroBlur(true);
  }
  function closeFavorites() {
    if (!favSection || !mainSection) return;
    favSection.hidden = true;
    mainSection.hidden = false;
    setHeroBlur(anyFilterActive());
  }
  if (viewFavsBtn) viewFavsBtn.addEventListener("click", showFavorites);
  if (closeFavsBtn) closeFavsBtn.addEventListener("click", closeFavorites);

  // -------- Utils --------
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c]);
  }
  function debounce(fn, delay = 300) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  }

  // -------- Init --------
  (async function init() {
    try {
      await populateFilters();
      await initHero();
      setHeroBlur(false);
    } catch (e) {
      console.error(e);
    }
  })();
})();
