// Interactions: header, reveals, word-by-word statement, counters, cursor.
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* header: hide on scroll down, show on scroll up */
  const header = document.querySelector(".site-header");
  let lastY = 0;
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 40);
    header.classList.toggle("is-hidden", y > lastY && y > 300);
    lastY = y;
  }, { passive: true });

  /* project filter */
  const filterBtns = document.querySelectorAll(".filters__btn");
  const tiles = document.querySelectorAll(".work-grid .tile");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on);
      });
      tiles.forEach((tile) => {
        const tags = (tile.dataset.tags || "").split(" ");
        // empty placeholder tiles only show under "All"
        tile.hidden = f !== "all" && !tags.includes(f);
      });
      // a filter shows every matching project, also the ones behind "See more"
      const grid = document.getElementById("work-grid");
      if (grid) grid.classList.toggle("is-filtered", f !== "all");
    });
  });

  /* "See more": show / hide the extra project tiles */
  const seeMore = document.getElementById("see-more");
  const grid = document.getElementById("work-grid");
  if (seeMore && grid) {
    seeMore.addEventListener("click", () => {
      const open = grid.classList.toggle("is-expanded");
      seeMore.setAttribute("aria-expanded", open);
      seeMore.innerHTML = open
        ? 'See less <span class="arrow" aria-hidden="true">↑</span>'
        : 'See more <span class="arrow" aria-hidden="true">↓</span>';
    });
  }

  /* project detail: floating panel filled from the clicked tile.
     Optional extra content per project: put a <template class="tile__detail"> inside the tile. */
  const modal = document.getElementById("project-modal");
  const projects = [...document.querySelectorAll(".work-grid .tile:not(.tile--empty)")];
  if (modal && projects.length) {
    const pm = modal.querySelector(".pm");
    const mImg = modal.querySelector(".pm__media img");
    const mTitle = modal.querySelector(".pm__title");
    const mDesc = modal.querySelector(".pm__desc");
    const mTags = modal.querySelector(".pm__tags");
    const mDetail = modal.querySelector(".pm__detail");
    const mNext = modal.querySelector(".pm__next-list");
    let lastTile = null;

    const show = (tile) => {
      const img = tile.querySelector(".tile__media img");
      mImg.src = img.getAttribute("src");
      mImg.alt = img.alt;
      mTitle.textContent = tile.querySelector(".tile__title").textContent;
      mDesc.textContent = tile.querySelector(".tile__desc").textContent;
      mTags.innerHTML = tile.querySelector(".tags")?.innerHTML || "";
      const tpl = tile.querySelector("template.tile__detail");
      mDetail.innerHTML = "";
      if (tpl) mDetail.append(tpl.content.cloneNode(true));
      else mDetail.innerHTML = '<p class="pm__soon">Full case study coming soon.</p>';

      // the next three projects, wrapping around the list
      const i = projects.indexOf(tile);
      mNext.innerHTML = "";
      for (let k = 1; k <= Math.min(3, projects.length - 1); k++) {
        const p = projects[(i + k) % projects.length];
        const pImg = p.querySelector(".tile__media img");
        const li = document.createElement("li");
        li.innerHTML = `<button type="button" class="pm__card">
            <span class="pm__card-media"><img src="${pImg.getAttribute("src")}" alt=""></span>
            <span class="pm__card-title"></span><span class="pm__card-arrow" aria-hidden="true">↗</span>
          </button>`;
        li.querySelector(".pm__card-title").textContent = p.querySelector(".tile__title").textContent;
        li.querySelector("button").addEventListener("click", () => { show(p); pm.focus({ preventScroll: true }); });
        mNext.append(li);
      }
      modal.scrollTop = 0;
    };

    projects.forEach((tile) => {
      tile.addEventListener("click", (e) => {
        e.preventDefault();
        lastTile = tile;
        show(tile);
        cursor?.classList.remove("is-view", "is-active");
        modal.showModal();
        modal.scrollTop = 0;
        pm.focus({ preventScroll: true });
      });
    });

    const close = () => modal.close();
    modal.querySelector(".pm__close").addEventListener("click", close);
    // click on the dimmed backdrop (outside the panel) closes it
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    modal.addEventListener("close", () => lastTile?.focus());
  }

  /* reveal on scroll */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      io.unobserve(e.target);
      const n = e.target.querySelector("[data-count]");
      if (n) countUp(n);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll("[data-reveal]").forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 0.08 + "s";
    io.observe(el);
  });

  function countUp(el) {
    const end = +el.dataset.count;
    const pad = (v) => String(v).padStart(2, "0");
    if (reduce) { el.textContent = pad(end); return; }
    const start = performance.now();
    (function tick(now) {
      const p = Math.min(1, (now - start) / 1200);
      el.textContent = pad(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  /* statement: light up words as you scroll */
  const statement = document.querySelector("[data-words]");
  if (statement) {
    statement.innerHTML = statement.textContent.trim().split(/[ \t\n\r]+/)
      .map((w) => `<span class="w">${w}</span>`).join(" ");
    const words = statement.querySelectorAll(".w");
    const update = () => {
      const r = statement.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < lit));
    };
    if (reduce) words.forEach((w) => w.classList.add("on"));
    else { window.addEventListener("scroll", update, { passive: true }); update(); }
  }

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* custom cursor */
  const cursor = document.querySelector(".cursor");
  if (cursor && finePointer) {
    let x = 0, y = 0, cx = 0, cy = 0;
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; cursor.classList.add("is-active"); });
    document.addEventListener("pointerleave", () => cursor.classList.remove("is-active"));
    (function loop() {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    })();
    document.querySelectorAll(".tile, .about__visual").forEach((el) => {
      el.addEventListener("pointerenter", () => cursor.classList.add("is-view"));
      el.addEventListener("pointerleave", () => cursor.classList.remove("is-view"));
    });
  }
})();
