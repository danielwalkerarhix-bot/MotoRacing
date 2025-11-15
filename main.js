/* ---------------------------
  Scroll menú (se ejecuta fuera de DOMContentLoaded porque puede necesitar seguimiento contínuo)
----------------------------*/
(function initScrollMenu() {
  const secciones = document.querySelectorAll(
    "#SCcompra, #SCmarketplace, #SCfinanciar, #SCseguros, #SCnoticias"
  );
  const enlacesMenu = document.querySelectorAll(".menu li a");
  if (!secciones.length || !enlacesMenu.length) return;

  window.addEventListener("scroll", () => {
    const scrollY = window.pageYOffset;
    enlacesMenu.forEach(link => link.classList.remove("active"));
    secciones.forEach(seccion => {
      const sectionHeight = seccion.offsetHeight;
      const sectionTop = seccion.offsetTop - 120;
      const sectionId = seccion.getAttribute("id");
      if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
        const link = document.querySelector('.menu a[href="#' + sectionId + '"]');
        if (link) link.classList.add("active");
      }
    });
  });
})();

/* ---------------------------
  DOMContentLoaded: inicializaciones dependientes del DOM
----------------------------*/
document.addEventListener("DOMContentLoaded", () => {
  console.log("✅ main.js cargado");

  /* =========================
     SWIPER: inicializaciones seguras (solo si existe la librería y el contenedor)
     ========================= */
  try {
    if (typeof Swiper !== "undefined") {
      // principal .mySwiper
      if (document.querySelector(".mySwiper")) {
        new Swiper(".mySwiper", {
          slidesPerView: 5,
          spaceBetween: 30,
          loop: true,
          navigation: {
            nextEl: ".swiper-button-next",
            prevEl: ".swiper-button-prev",
          },
          autoplay: {
            delay: 2000,
            disableOnInteraction: false,
          },
          breakpoints: {
            768: { slidesPerView: 4 },
            480: { slidesPerView: 2 },
          }
        });
        console.log("Swiper .mySwiper iniciado");
      }

      // marcas-swiper (si existe)
      if (document.querySelector(".marcas-swiper")) {
        new Swiper(".marcas-swiper", {
          slidesPerView: 5,
          spaceBetween: 30,
          navigation: {
            nextEl: ".marcas-swiper .swiper-button-next",
            prevEl: ".marcas-swiper .swiper-button-prev",
          },
          loop: true,
          autoplay: {
            delay: 1840,
            disableOnInteraction: false,
          },
          breakpoints: {
            768: { slidesPerView: 4 },
            480: { slidesPerView: 2 },
          }
        });
        console.log("Swiper .marcas-swiper iniciado");
      }
    } else {
      console.log("Swiper no está disponible (no se inicializan sliders).");
    }
  } catch (err) {
    console.warn("Error al inicializar Swiper:", err);
  }

  /* =========================
     FILTROS + PAGINACIÓN (Marketplace)
     ========================= */
  (function initMarketplaceFilters() {
    const rango = document.getElementById("precio");
    const precioValor = document.getElementById("precio-valor");
    const btnFiltrar = document.querySelector(".btn-filtrar");
    const tipoSel = document.getElementById("tipo");
    const anioSel = document.getElementById("anio");
    const cilindrajeSel = document.getElementById("cilindraje");
    const marcaSel = document.getElementById("marca");
    const ubicacionSel = document.getElementById("ubicacion");
    const ubicacionCustom = document.getElementById("ubicacion-custom");
    const motosSection = document.querySelector(".motos-section");

    if (!motosSection) {
      // No estamos en marketplace.html
      return;
    }

    // Leer params URL (si existen) y aplicar
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has("tipo") && tipoSel) tipoSel.value = urlParams.get("tipo");
    if (urlParams.has("marca") && marcaSel) marcaSel.value = urlParams.get("marca");
    if (urlParams.has("anio") && anioSel) anioSel.value = urlParams.get("anio");
    if (urlParams.has("cilindraje") && cilindrajeSel) cilindrajeSel.value = urlParams.get("cilindraje");

    const allCards = Array.from(document.querySelectorAll(".moto-card"));
    let pagination = document.querySelector(".pagination");
    if (!pagination) {
      pagination = document.createElement("div");
      pagination.className = "pagination";
      motosSection.after(pagination);
    }

    const noResults = document.getElementById("no-results");
    const noResultsText = document.getElementById("no-results-text");

    const perPage = 12;
    let currentPage = 1;
    let filteredCards = allCards.slice();

    const formatCurrency = n => "$" + Number(n || 0).toLocaleString("es-CO");
    const normalize = s => (s || "").toString().trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    function getCardPrice(card) {
      const ds = (card.dataset && (card.dataset.precio || card.dataset.price)) || "";
      if (ds) return parseInt(String(ds).replace(/\D/g, ""), 10) || Infinity;
      const p = card.querySelector(".price")?.textContent || "";
      return parseInt(p.replace(/\D/g, ""), 10) || Infinity;
    }

    function getCardYear(card) {
      const text = card.querySelector(".moto-details")?.textContent || "";
      const match = text.match(/\b(19|20)\d{2}\b/);
      return match ? parseInt(match[0], 10) : null;
    }

    const getData = (card, key) => normalize(card.dataset[key] || "");

    function matchesCilindraje(card, selectedCategory) {
      if (!selectedCategory) return true;
      const ds = card.dataset.cilindraje || "";
      let cc = parseInt(String(ds).replace(/\D/g, ""), 10) || 0;
      if (!cc) {
        const text = card.querySelector(".moto-info h4")?.textContent || card.querySelector(".moto-details")?.textContent || "";
        const m = text.match(/(\d{2,4})\s*cc/i);
        cc = m ? parseInt(m[1], 10) : 0;
      }
      if (!cc) return false;
      if (selectedCategory === "bajo") return cc >= 70 && cc <= 299;
      if (selectedCategory === "medio") return cc >= 300 && cc <= 699;
      if (selectedCategory === "alto") return cc >= 700 && cc <= 1300;
      return true;
    }

    function cardMatchesFilters(card) {
      const maxPrice = parseInt(rango?.value || "250000000", 10);
      const tipo = normalize(tipoSel?.value || "");
      const anio = (anioSel?.value || "").trim();
      const cilindraje = (cilindrajeSel?.value || "").trim();
      const marca = normalize(marcaSel?.value || "");
      const ubicacionSelect = normalize(ubicacionSel?.value || "");
      const ubicacionInput = normalize(ubicacionCustom?.value || "");
      const nombreInput = normalize(document.getElementById("nombre-custom")?.value || "");

      if (getCardPrice(card) > maxPrice) return false;
      if (tipo && getData(card, "tipo") !== tipo) return false;
      const year = getCardYear(card);
      if (anio && year && String(year) !== anio) return false;
      if (!matchesCilindraje(card, cilindraje)) return false;
      if (marca && getData(card, "marca") !== marca) return false;

      const ubicacionCard = getData(card, "ubicacion");
      if (ubicacionInput) {
        if (!ubicacionCard.includes(ubicacionInput)) return false;
      } else if (ubicacionSelect) {
        if (ubicacionCard !== ubicacionSelect) return false;
      }

      if (nombreInput) {
        const nombreCard = normalize(card.querySelector("h3")?.textContent || "");
        if (!nombreCard.includes(nombreInput)) return false;
      }
      return true;
    }

    function renderPage() {
      allCards.forEach(card => (card.style.display = "none"));
      const start = (currentPage - 1) * perPage;
      const end = start + perPage;
      const pageItems = filteredCards.slice(start, end);
      pageItems.forEach(card => (card.style.display = "block"));
    }

    function renderPagination() {
      const totalPages = Math.ceil(filteredCards.length / perPage) || 1;
      pagination.innerHTML = "";
      if (filteredCards.length <= perPage) {
        pagination.style.display = "none";
        return;
      }
      pagination.style.display = "";

      const prev = document.createElement("button");
      prev.textContent = "◀";
      prev.className = "page-btn prev";
      prev.disabled = currentPage === 1;
      prev.addEventListener("click", () => {
        if (currentPage > 1) {
          currentPage--;
          applyFiltersAndPaginate(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      pagination.appendChild(prev);

      for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement("button");
        btn.textContent = i;
        btn.className = "page-btn" + (i === currentPage ? " active" : "");
        btn.addEventListener("click", () => {
          currentPage = i;
          applyFiltersAndPaginate(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
        pagination.appendChild(btn);
      }

      const next = document.createElement("button");
      next.textContent = "▶";
      next.className = "page-btn next";
      next.disabled = currentPage === totalPages;
      next.addEventListener("click", () => {
        if (currentPage < totalPages) {
          currentPage++;
          applyFiltersAndPaginate(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      pagination.appendChild(next);
    }

    function updateNoResults() {
      if (!noResults) return;
      if (filteredCards.length === 0) {
        const lugar = ubicacionCustom?.value?.trim();
        noResultsText.textContent = lugar
          ? `No hay motos encontradas en "${lugar}".`
          : "No se encontraron motos con esos filtros.";
        noResults.style.display = "block";
      } else {
        noResults.style.display = "none";
      }
    }

    function applyFiltersAndPaginate(resetToFirst = true) {
      filteredCards = allCards.filter(cardMatchesFilters);
      if (resetToFirst) currentPage = 1;

      // animación de salida
      motosSection.classList.add("fade-out");
      setTimeout(() => {
        renderPage();
        renderPagination();
        updateNoResults();
        motosSection.classList.remove("fade-out");

        // animar aparición ordenada
        const cards = motosSection.querySelectorAll(".moto-card");
        cards.forEach((card, i) => {
          card.classList.remove("show");
          setTimeout(() => card.classList.add("show"), i * 80);
        });
      }, 300);
    }

    // eventos UI
    if (rango && precioValor) {
      precioValor.textContent = formatCurrency(rango.value);
      rango.addEventListener("input", () => {
        precioValor.textContent = formatCurrency(rango.value);
        applyFiltersAndPaginate(true);
      });
    }

    [tipoSel, anioSel, cilindrajeSel, marcaSel, ubicacionSel].forEach(el => {
      el?.addEventListener("change", () => applyFiltersAndPaginate(true));
    });

    ubicacionCustom?.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyFiltersAndPaginate(true);
      }
    });

    const nombreInput = document.getElementById("nombre-custom");
    nombreInput?.addEventListener("input", () => applyFiltersAndPaginate(true));

    btnFiltrar?.addEventListener("click", e => {
      e.preventDefault();
      applyFiltersAndPaginate(true);
    });

    // inicial
    applyFiltersAndPaginate(true);
    console.log("Marketplace: filtros/paginación inicializados (cards:", allCards.length + ")");
  })();

  /* =========================
   DETALLE DE MOTO: galería + información (detalle_moto.html)
   ========================= */
  (function initDetalleMotoPage() {
  // Detectar si estamos en la página de detalle
  const detalleMain = document.querySelector(".detalle-container");
  if (!detalleMain) return;

  // Intentamos leer la moto seleccionada en localStorage
  const data = JSON.parse(localStorage.getItem("motoSeleccionada") || "{}");
  if (!data || !data.nombre) {
    console.warn("detalle_moto: no se encontró motoSeleccionada en localStorage");
    return;
  }

  // =========================
  // POBLAR DATOS BÁSICOS
  // =========================
  const tituloEl = document.getElementById("titulo-moto");
  const descEl = document.getElementById("descripcion-moto");
  const precioEl = document.getElementById("precio-moto");

  if (tituloEl) tituloEl.textContent = data.nombre || "Moto sin nombre";
  if (descEl) descEl.textContent = data.descripcion || "Sin descripción";
  if (precioEl) precioEl.textContent = data.precio || "$0";

  // =========================
  // POBLAR DETALLES TÉCNICOS
  // =========================
  const listaDetalles = document.querySelector(".detalle-lista");
  if (listaDetalles) {
    listaDetalles.innerHTML = `
      <li><strong>Cilindraje:</strong> ${data.cilindraje || "N/D"}</li>
      <li><strong>Marca:</strong> ${data.marca || "N/D"}</li>
      <li><strong>Tipo de moto:</strong> ${data.tipo || "N/D"}</li>
      <li><strong>Ubicación:</strong> ${data.ubicacion || "N/D"}</li>
    `;
  }

  // =========================
  // GALERÍA DE IMÁGENES
  // =========================
  const principalImg = document.getElementById("imagen-principal");
  const miniContainer = document.querySelector(".miniaturas");
  const contadorActual = document.getElementById("indice-actual");
  const totalImgsEl = document.getElementById("total-imagenes");
  const btnIzq = document.querySelector(".flecha-izquierda");
  const btnDer = document.querySelector(".flecha-derecha");

  // Aseguramos que haya galería
  const galeria = Array.isArray(data.galeria) && data.galeria.length
    ? data.galeria
    : [principalImg?.src || "img/default.jpg"];

  let idx = 0;

  // Crear miniaturas dinámicamente
  if (miniContainer) {
    miniContainer.innerHTML = "";
    galeria.forEach((src, i) => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = `Imagen ${i + 1}`;
      img.className = "miniatura";
      if (i === 0) img.classList.add("activa");
      miniContainer.appendChild(img);
    });
  }

  const miniaturasNodes = Array.from(document.querySelectorAll(".miniatura"));
  const total = galeria.length;

  if (totalImgsEl) totalImgsEl.textContent = total;
  if (contadorActual) contadorActual.textContent = idx + 1;
  if (principalImg) principalImg.src = galeria[idx];

  // Función para actualizar imagen principal
  function actualizar(idxNuevo) {
    idx = (idxNuevo + galeria.length) % galeria.length;
    if (principalImg) {
      principalImg.classList.add("fade-out");
      setTimeout(() => {
        principalImg.src = galeria[idx];
        principalImg.classList.remove("fade-out");
      }, 180);
    }
    if (contadorActual) contadorActual.textContent = idx + 1;
    miniaturasNodes.forEach((m, i) => m.classList.toggle("activa", i === idx));
  }

  // Eventos miniaturas
  miniaturasNodes.forEach((m, i) => m.addEventListener("click", () => actualizar(i)));

  // Flechas navegación
  if (btnIzq) btnIzq.addEventListener("click", () => actualizar(idx - 1));
  if (btnDer) btnDer.addEventListener("click", () => actualizar(idx + 1));

  console.log("✅ detalle_moto: galería e información cargadas correctamente");
})();

  /* =========================
     ABRIR DETALLE DESDE UNA TARJETA (marketplace -> detalle_moto.html)
     ========================= */
  (function initOpenDetalleFromCards() {
    const tarjetas = Array.from(document.querySelectorAll(".moto-card"));
    if (!tarjetas.length) {
      // no estamos en marketplace o no hay tarjetas
      return;
    }

    tarjetas.forEach(card => {
      card.style.cursor = "pointer";
      card.addEventListener("click", e => {
        if (e.target.closest(".btn-contact") || e.target.closest(".btn-whatsapp")) return;

        const nombre = card.querySelector("h3")?.textContent?.trim() || card.dataset.nombreCustom || "Moto sin nombre";
        const descripcion = card.querySelector("h4")?.textContent?.trim() || "";
        const precio = card.querySelector(".price")?.textContent?.trim() || "";
        // leer galerías y otros data-attributes si existen
        let galeria = [];
        try {
          if (card.dataset.galeria) galeria = JSON.parse(card.dataset.galeria);
        } catch (err) {
          console.warn("data-galeria inválido en tarjeta:", err);
        }
        if (!galeria.length) {
          const imgSrc = card.querySelector("img")?.src;
          if (imgSrc) galeria = [imgSrc];
        }

        // recoger más campos (opcional)
        const tipo = card.dataset.tipo || "";
        const cilindraje = card.dataset.cilindraje || "";
        const marca = card.dataset.marca || "";
        const ubicacion = card.dataset.ubicacion || "";
        const ano = card.dataset.ano || card.dataset.anio || "";

        const moto = {
          nombre,
          descripcion,
          precio,
          galeria,
          tipo,
          cilindraje,
          marca,
          ubicacion,
          ano
        };

        localStorage.setItem("motoSeleccionada", JSON.stringify(moto));
        console.log("➡️ Abriendo detalle de:", nombre);
        // redirigir
        window.location.href = "detalle_moto.html";
      });
    });
  })();

  /* =========================
     DETALLE: Contactar vendedor provisional (en ambas páginas si existe)
     ========================= */
  (function initContactButtons() {
    document.querySelectorAll(".btn-contact, .btn-contacto").forEach(btn => {
      btn.addEventListener("click", e => {
        e.preventDefault();
        const card = e.target.closest(".moto-card");
        const title = card?.querySelector("h3")?.textContent || document.getElementById("titulo-moto")?.textContent || "vehículo";
        alert(`Contactar vendedor de: ${title} (aquí se abrirá el modal más adelante)`);
      });
    });
  })();

  /* =========================
   GUARDAR Y RESTAURAR PAGINACIÓN AL VOLVER
   ========================= */
(function handlePaginationRestore() {
  // Guarda la página actual cuando se abre una tarjeta
  document.addEventListener("click", (e) => {
    const card = e.target.closest(".moto-card");
    if (!card) return;

    const activePage = document.querySelector(".pagination .active");
    if (activePage) {
      localStorage.setItem("paginaMarketplace", activePage.textContent.trim());
    }
  });

  // Restaura la página guardada al cargar marketplace.html
  window.addEventListener("DOMContentLoaded", () => {
    const paginaGuardada = localStorage.getItem("paginaMarketplace");
    if (!paginaGuardada) return;

    // pequeño retardo para esperar a que las tarjetas/paginación existan
    setTimeout(() => {
      const botones = document.querySelectorAll(".pagination button");
      botones.forEach((btn) => {
        if (btn.textContent.trim() === paginaGuardada) {
          btn.click(); // simula el click
          console.log(`🔁 Paginación restaurada a la página ${paginaGuardada}`);
        }
      });
    }, 700);
  });
})();


}); // end DOMContentLoaded

// ===================================
// SECCIÓN: CARGAR DETALLE DE MOTO
// ===================================
document.addEventListener("DOMContentLoaded", () => {
  const detallePage = document.querySelector(".galeria"); 
  if (!detallePage) return;

  // Recuperar moto del localStorage
  const motoGuardada = localStorage.getItem("motoSeleccionada");
  if (!motoGuardada) {
    console.warn("⚠️ No hay datos de moto guardados en localStorage");
    return;
  }

  const moto = JSON.parse(motoGuardada);

  // Mostrar datos básicos (si existen esos elementos en tu HTML)
  const titulo = document.querySelector(".titulo-moto");
  const descripcion = document.querySelector(".descripcion-moto");
  const precio = document.querySelector(".precio-moto");

  if (titulo) titulo.textContent = moto.nombre || "Moto sin nombre";
  if (descripcion) descripcion.textContent = moto.descripcion || "Sin descripción";
  if (precio) precio.textContent = moto.precio || "$0";

  // === GALERÍA ===
  const galeriaPrincipal = document.querySelector("#imagen-principal");
  const miniaturasContainer = document.querySelector(".miniaturas");
  const indiceActual = document.getElementById("indice-actual");
  const totalImagenes = document.getElementById("total-imagenes");
  const flechaIzq = document.querySelector(".flecha-izquierda");
  const flechaDer = document.querySelector(".flecha-derecha");

  if (!galeriaPrincipal || !miniaturasContainer) return;

  // Limpiar miniaturas existentes
  miniaturasContainer.innerHTML = "";

  // Cargar imágenes dinámicamente
  moto.galeria.forEach((src, i) => {
    const mini = document.createElement("img");
    mini.src = src;
    mini.className = "miniatura" + (i === 0 ? " activa" : "");
    mini.alt = `Miniatura ${i + 1}`;
    mini.addEventListener("click", () => {
      indice = i;
      actualizarImagen();
    });
    miniaturasContainer.appendChild(mini);
  });

  // Inicializar galería
  let indice = 0;
  const miniaturas = miniaturasContainer.querySelectorAll(".miniatura");
  totalImagenes.textContent = miniaturas.length;

  function actualizarImagen() {
    galeriaPrincipal.src = miniaturas[indice].src;
    indiceActual.textContent = indice + 1;
    miniaturas.forEach((mini, i) => {
      mini.classList.toggle("activa", i === indice);
    });
  }

  flechaIzq.addEventListener("click", () => {
    indice = (indice - 1 + miniaturas.length) % miniaturas.length;
    actualizarImagen();
  });

  flechaDer.addEventListener("click", () => {
    indice = (indice + 1) % miniaturas.length;
    actualizarImagen();
  });

  actualizarImagen();
});

//============prueba de automatizacion==================================================//

const contenedorMotos = document.querySelector('.motos-section');

motos.forEach(moto => {
  const card = document.createElement('div');
  card.classList.add('moto-card');
  card.dataset.tipo = moto.tipo;
  card.dataset.cilindraje = moto.cilindraje;
  card.dataset.marca = moto.marca;
  card.dataset.ubicacion = moto.ubicacion;
  card.dataset.ano = moto.ano;
  card.dataset.galeria = JSON.stringify(moto.galeria);

  card.innerHTML = `
    <div class="moto-image">
      <img src="${moto.galeria[0]}" alt="${moto.nombre}">
    </div>
    <div class="moto-info">
      <h3>${moto.nombre}</h3>
      <h4>${moto.descripcion}</h4>
      <p class="moto-details">${moto.ubicacion} · ${moto.km} · ${moto.ano}</p>
      <h4 class="price">${moto.precio}</h4>
      <div class="moto-buttons">
        <button class="btn-contact">Contactar vendedor</button>
        <a class="btn-whatsapp" href="https://wa.me/573046507676?text=Hola%2C%20estoy%20interesado%20en%20la%20moto%20${encodeURIComponent(moto.nombre)}" target="_blank" rel="noopener noreferrer">
          <img src="https://upload.wikimedia.org/wikipedia/commons/5/5e/WhatsApp_icon.png" alt="WhatsApp">
        </a>
      </div>
    </div>
  `;
  contenedorMotos.appendChild(card);
});

