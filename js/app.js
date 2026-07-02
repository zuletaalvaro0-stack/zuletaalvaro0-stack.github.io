/* =========================================================
   SWEET AROM PERFUMERÍA — app.js
   Catálogo dinámico + buscador + filtros + WhatsApp
   ========================================================= */
(function () {
  "use strict";

  // ---- CONFIGURACIÓN ------------------------------------------------
  const WHATSAPP_NUMBER = "573000000000"; // TODO: reemplazar por el número real (formato: código país + número, sin +, sin espacios)
  const PRODUCTS_URL = "data/productos.json";
  const PAGE_SIZE = 12;

  // ---- ESTADO ---------------------------------------------------------
  let allProducts = [];
  let filtered = [];
  let visibleCount = PAGE_SIZE;
  let state = { q: "", genero: "todos", marca: "todas", nicho: false };

  // ---- ICONO PLACEHOLDER (frasco de perfume, SVG inline en dorado/morado) ----
  function bottleSVG() {
    return `
    <svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="gGlass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5b2a86" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#b8935a" stop-opacity="0.35"/>
        </linearGradient>
      </defs>
      <rect x="40" y="10" width="40" height="20" rx="4" fill="#b8935a"/>
      <rect x="50" y="2" width="20" height="12" rx="3" fill="#1b1420"/>
      <rect x="26" y="34" width="68" height="112" rx="14" fill="url(#gGlass)" stroke="#5b2a86" stroke-width="2"/>
      <rect x="34" y="60" width="52" height="2" fill="#b8935a" opacity="0.6"/>
      <rect x="34" y="70" width="34" height="2" fill="#b8935a" opacity="0.4"/>
    </svg>`;
  }

  // ---- UTILIDADES -------------------------------------------------------
  function normalize(str) {
    return (str || "")
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function formatPrice(p) {
    if (p === null || p === undefined || p === 0) return null;
    return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(p);
  }

  function waLink(product) {
    const msg = `Hola Sweet Arom Perfumería 🌸, quiero información sobre *${product.nombre} (${product.marca})*. ¿Está disponible?`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function generoLabel(g) {
    return { hombre: "Hombre", mujer: "Mujer", unisex: "Unisex" }[g] || g;
  }

  // ---- CARGA DE DATOS -----------------------------------------------
  async function loadProducts() {
    try {
      const res = await fetch(PRODUCTS_URL);
      if (!res.ok) throw new Error("No se pudo cargar el catálogo");
      allProducts = await res.json();
    } catch (err) {
      console.error(err);
      allProducts = [];
    }
    buildBrandFilter();
    applyFilters();
  }

  // ---- CONSTRUCCIÓN DE FILTRO DE MARCA (dinámico desde el JSON) -----
  function buildBrandFilter() {
    const select = document.getElementById("filterMarca");
    if (!select) return;
    const brands = [...new Set(allProducts.map((p) => p.marca))].sort((a, b) => a.localeCompare(b));
    brands.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b;
      opt.textContent = b;
      select.appendChild(opt);
    });
  }

  // ---- FILTRADO ---------------------------------------------------------
  function applyFilters() {
    const q = normalize(state.q);
    filtered = allProducts.filter((p) => {
      const matchesQ =
        !q ||
        normalize(p.nombre).includes(q) ||
        normalize(p.marca).includes(q) ||
        normalize(p.familia_olfativa).includes(q);

      const matchesGenero = state.genero === "todos" || p.genero === state.genero;
      const matchesMarca = state.marca === "todas" || p.marca === state.marca;
      const matchesNicho = !state.nicho || p.nicho === true;

      return matchesQ && matchesGenero && matchesMarca && matchesNicho;
    });
    visibleCount = PAGE_SIZE;
    renderGrid();
  }

  // ---- RENDER DE TARJETAS -------------------------------------------
  function cardHTML(p) {
    const price = formatPrice(p.precio);
    return `
    <div class="col-6 col-md-4 col-lg-3">
      <div class="product-card" data-id="${p.id}">
        <div class="product-media">
          ${p.nuevo ? '<span class="badge-tag">Nuevo</span>' : ""}
          <span class="badge-genero">${generoLabel(p.genero)}</span>
          ${bottleSVG()}
        </div>
        <div class="product-body">
          <span class="product-brand">${p.marca}</span>
          <h3 class="product-name">${p.nombre}</h3>
          <p class="product-family">${p.familia_olfativa}</p>
          <p class="product-price">
            ${price ? price : '<span class="ask">Precio por WhatsApp</span>'}
          </p>
          <a class="btn-wa-small" href="${waLink(p)}" target="_blank" rel="noopener">
            <i class="bi bi-whatsapp"></i> Comprar por WhatsApp
          </a>
        </div>
      </div>
    </div>`;
  }

  function renderGrid() {
    const grid = document.getElementById("catalogGrid");
    const meta = document.getElementById("resultsMeta");
    const loadMoreWrap = document.getElementById("loadMoreWrap");
    if (!grid) return;

    if (filtered.length === 0) {
      grid.innerHTML = "";
      meta.textContent = "";
      document.getElementById("emptyState").classList.remove("d-none");
      loadMoreWrap.classList.add("d-none");
      return;
    }
    document.getElementById("emptyState").classList.add("d-none");

    const toShow = filtered.slice(0, visibleCount);
    grid.innerHTML = toShow.map(cardHTML).join("");
    meta.textContent = `Mostrando ${toShow.length} de ${filtered.length} fragancias`;

    loadMoreWrap.classList.toggle("d-none", visibleCount >= filtered.length);

    // animación de entrada escalonada
    requestAnimationFrame(() => {
      grid.querySelectorAll(".product-card").forEach((el, i) => {
        setTimeout(() => el.classList.add("is-visible"), i * 35);
      });
    });
  }

  // ---- EVENTOS UI -----------------------------------------------------
  function bindEvents() {
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      let t;
      searchInput.addEventListener("input", (e) => {
        clearTimeout(t);
        t = setTimeout(() => {
          state.q = e.target.value;
          applyFilters();
        }, 180);
      });
    }

    document.querySelectorAll("[data-genero-chip]").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("[data-genero-chip]").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.genero = chip.dataset.generoChip;
        applyFilters();
      });
    });

    const nichoChip = document.getElementById("filterNicho");
    if (nichoChip) {
      nichoChip.addEventListener("click", () => {
        state.nicho = !state.nicho;
        nichoChip.classList.toggle("active", state.nicho);
        applyFilters();
      });
    }

    const marcaSelect = document.getElementById("filterMarca");
    if (marcaSelect) {
      marcaSelect.addEventListener("change", (e) => {
        state.marca = e.target.value;
        applyFilters();
      });
    }

    const loadMoreBtn = document.getElementById("loadMoreBtn");
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        visibleCount += PAGE_SIZE;
        renderGrid();
      });
    }

    // categorías -> filtran catálogo y hacen scroll
    document.querySelectorAll("[data-cat-filter]").forEach((card) => {
      card.addEventListener("click", () => {
        const val = card.dataset.catFilter;
        document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
        if (val === "nicho") {
          state.nicho = true;
          document.getElementById("filterNicho")?.classList.add("active");
          state.genero = "todos";
        } else {
          state.genero = val;
          state.nicho = false;
          document.getElementById("filterNicho")?.classList.remove("active");
        }
        document.querySelectorAll("[data-genero-chip]").forEach((c) => {
          c.classList.toggle("active", c.dataset.generoChip === state.genero);
        });
        applyFilters();
      });
    });
  }

  // ---- HEADER: sombra al hacer scroll + link activo -------------------
  function bindHeaderScroll() {
    const header = document.getElementById("siteHeader");
    if (!header) return;
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // ---- WHATSAPP genérico (header, hero, banda CTA) ----------------------
  function bindGenericWhatsapp() {
    document.querySelectorAll("[data-wa-generic]").forEach((btn) => {
      const msg = "Hola Sweet Arom Perfumería 🌸, quiero conocer más sobre sus fragancias.";
      btn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
      btn.target = "_blank";
      btn.rel = "noopener";
    });
    const float = document.getElementById("waFloat");
    if (float) {
      const msg = "Hola Sweet Arom Perfumería 🌸, quiero conocer más sobre sus fragancias.";
      float.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
    }
  }

  // ---- INIT ---------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("year").textContent = new Date().getFullYear();
    bindHeaderScroll();
    bindGenericWhatsapp();
    bindEvents();
    loadProducts();
  });
})();
