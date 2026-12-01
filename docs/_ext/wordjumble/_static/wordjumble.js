document.addEventListener("DOMContentLoaded", () => {
  const blocks = Array.from(document.querySelectorAll(".wordjumble-block"));
  if (blocks.length === 0) return;

  blocks.forEach((block) => {
    const inputs = Array.from(block.querySelectorAll(".wj-input"));
    const tileItems = Array.from(block.querySelectorAll(".wj-tile-item"));
    if (inputs.length === 0 && tileItems.length === 0) return;

    if (tileItems.length > 0) setupTiles(block, tileItems);
    if (tileItems.length > 0 && block.classList.contains("wj-fit")) setupFit(tileItems);

    // Build Control Panel UI
    const panel = document.createElement("div");
    panel.className = "wordjumble-global-panel";

    const btnScore = document.createElement("button");
    btnScore.type = "button";
    btnScore.className = "wordjumble-btn-score";
    btnScore.textContent = "Check";

    const btnReset = document.createElement("button");
    btnReset.type = "button";
    btnReset.className = "wordjumble-btn-reset";
    btnReset.textContent = "Reset";

    const scoreBadge = document.createElement("span");
    scoreBadge.className = "wordjumble-output";
    scoreBadge.style.display = "none";

    const btnAuto = document.createElement("button");
    btnAuto.type = "button";
    btnAuto.className = "wordjumble-btn-auto";
    btnAuto.title = "Mark each word correct as soon as you get it right";

    panel.appendChild(btnScore);
    panel.appendChild(btnReset);
    panel.appendChild(btnAuto);
    panel.appendChild(scoreBadge);
    block.appendChild(panel);

    /* ---------- Auto feedback: mark words correct as they are done ---------- */
    let autoOn = block.dataset.autoFeedback === "true";
    const totalWords = inputs.length + tileItems.length;
    const norm = (s) => (s || "").trim().toLowerCase();

    function showAutoState() {
      btnAuto.setAttribute("aria-pressed", autoOn ? "true" : "false");
      btnAuto.textContent = autoOn ? "Auto feedback: On" : "Auto feedback: Off";
    }

    function updateProgress() {
      if (!autoOn || block.dataset.disabled === "true") return;
      const done = block.querySelectorAll(".wj-live").length;
      scoreBadge.className = "wordjumble-output";
      scoreBadge.style.display = "inline-block";
      if (done === totalWords) {
        scoreBadge.textContent = `All ${totalWords} correct!`;
        scoreBadge.classList.add("high");
      } else {
        scoreBadge.textContent = `${done} / ${totalWords} correct`;
      }
    }

    function liveInput(input) {
      if (!autoOn || block.dataset.disabled === "true" || input.disabled) return;
      if (norm(input.value) !== "" && norm(input.value) === norm(input.dataset.answer)) {
        input.classList.add("wj-correct", "wj-live");
        input.disabled = true;
      }
    }

    function liveTiles(item) {
      if (!item || !autoOn || block.dataset.disabled === "true") return;
      if (item.classList.contains("wj-live")) return;
      const current = Array.from(item.querySelectorAll(".wj-tile")).map((t) => t.textContent).join("");
      if (current === item.dataset.answer) {
        item.classList.add("wj-correct", "wj-live");
        item.querySelectorAll("button.wj-tile").forEach((t) => {
          t.classList.remove("wj-selected");
          t.disabled = true;
        });
      }
    }

    function liveAll() {
      inputs.forEach(liveInput);
      tileItems.forEach(liveTiles);
      updateProgress();
    }

    function clearLive() {
      block.querySelectorAll(".wj-live").forEach((el) => {
        el.classList.remove("wj-correct", "wj-live");
        if (el.matches("input")) el.disabled = false;
        el.querySelectorAll("button.wj-tile").forEach((t) => (t.disabled = false));
      });
    }

    inputs.forEach((input) =>
      input.addEventListener("input", () => {
        liveInput(input);
        updateProgress();
      })
    );
    block.addEventListener("wj-change", (e) => {
      liveTiles(e.target.closest(".wj-tile-item"));
      updateProgress();
    });

    btnAuto.addEventListener("click", () => {
      autoOn = !autoOn;
      showAutoState();
      if (autoOn) {
        liveAll();
      } else if (block.dataset.disabled !== "true") {
        clearLive();
        scoreBadge.style.display = "none";
      }
    });

    showAutoState();
    if (autoOn) liveAll();

    // Scoring Listener
    btnScore.addEventListener("click", () => {
      block.dataset.disabled = "true";
      btnScore.disabled = true;
      btnAuto.disabled = true;

      let correctCount = 0;
      const totalTargets = inputs.length + tileItems.length;

      inputs.forEach((input) => {
        input.disabled = true;
        const userAnswer = input.value.trim().toLowerCase();
        const expectedAnswer = (input.dataset.answer || "").trim().toLowerCase();

        if (userAnswer === expectedAnswer && userAnswer !== "") {
          input.classList.add("wj-correct");
          correctCount++;
        } else {
          input.classList.add("wj-incorrect");
          addAnswerBadge(input.parentNode, input.dataset.answer);
        }
      });

      tileItems.forEach((item) => {
        clearSelection(block);
        item.querySelectorAll("button.wj-tile").forEach((t) => (t.disabled = true));
        const current = Array.from(item.querySelectorAll(".wj-tile"))
          .map((t) => t.textContent)
          .join("");
        if (current === item.dataset.answer) {
          item.classList.add("wj-correct");
          correctCount++;
        } else {
          item.classList.add("wj-incorrect");
          addAnswerBadge(item, item.dataset.answer);
        }
      });

      // Output Score Badge
      scoreBadge.textContent = `Score: ${correctCount} / ${totalTargets}`;
      scoreBadge.style.display = "inline-block";
      scoreBadge.className = "wordjumble-output";

      const accuracy = totalTargets === 0 ? 0 : correctCount / totalTargets;
      if (accuracy >= 0.8) scoreBadge.classList.add("high");
      else if (accuracy >= 0.5) scoreBadge.classList.add("medium");
      else scoreBadge.classList.add("low");
    });

    // Reset Listener
    btnReset.addEventListener("click", () => {
      block.dataset.disabled = "false";
      btnScore.disabled = false;
      btnAuto.disabled = false;

      block.querySelectorAll(".wj-correct-answer").forEach((badge) => badge.remove());

      inputs.forEach((input) => {
        input.disabled = false;
        input.value = "";
        input.className = "wj-input";
      });

      tileItems.forEach((item) => {
        item.classList.remove("wj-correct", "wj-incorrect", "wj-live");
        const row = item.querySelector(".wj-tiles");
        (item._startOrder || []).forEach((t) => row.appendChild(t));
        item.querySelectorAll("button.wj-tile").forEach((t) => (t.disabled = false));
      });
      clearSelection(block);

      scoreBadge.style.display = "none";
      updateProgress();
    });
  });

  /* ------------------------------------------------------------------
     :fit: - keep each word on one line. If a word is too wide, first make
     its tiles narrower (wj-tight), then shrink its letters until it fits.
     ------------------------------------------------------------------ */
  function setupFit(tileItems) {
    const MIN_FIT = 0.4;

    function fitOne(item) {
      const row = item.querySelector(".wj-tiles");
      if (!row) return;
      row.classList.remove("wj-tight");
      row.style.removeProperty("--wj-fit");
      const available = item.clientWidth;
      if (!available || row.scrollWidth <= available) return;

      row.classList.add("wj-tight");
      let fit = 1;
      for (let i = 0; i < 4 && row.scrollWidth > available && fit > MIN_FIT; i++) {
        fit = Math.max(MIN_FIT, fit * (available / row.scrollWidth) * 0.98);
        row.style.setProperty("--wj-fit", fit.toFixed(3));
      }
    }

    const fitAll = () => tileItems.forEach(fitOne);
    fitAll();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);

    let timer = null;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(fitAll, 100);
    });
  }

  function addAnswerBadge(parent, answer) {
    const answerBadge = document.createElement("span");
    answerBadge.className = "wj-correct-answer";
    answerBadge.textContent = `(${answer})`;
    parent.appendChild(answerBadge);
  }

  function clearSelection(block) {
    block.querySelectorAll(".wj-tile.wj-selected").forEach((t) => t.classList.remove("wj-selected"));
  }

  /* ------------------------------------------------------------------
     Letter tiles: click two tiles to swap, or drag a tile to a new spot
     ------------------------------------------------------------------ */
  function setupTiles(block, tileItems) {
    const DRAG_THRESHOLD = 6; // px the pointer must move before it counts as a drag

    tileItems.forEach((item) => {
      const row = item.querySelector(".wj-tiles");
      item._startOrder = Array.from(row.children);

      row.querySelectorAll("button.wj-tile").forEach((tile) => {
        tile.addEventListener("pointerdown", (e) => onPointerDown(e, tile, row));
        // Keyboard users: Enter/Space fires click with detail 0
        tile.addEventListener("click", (e) => {
          if (e.detail === 0) handleTap(tile, row);
        });
      });
    });

    function swapNodes(a, b) {
      if (a === b) return;
      const marker = document.createElement("span");
      a.parentNode.insertBefore(marker, a);
      b.parentNode.insertBefore(a, b);
      marker.parentNode.insertBefore(b, marker);
      marker.remove();
    }

    function flash(tiles) {
      tiles.forEach((t) => {
        t.classList.remove("wj-moved");
        void t.offsetWidth; // restart animation
        t.classList.add("wj-moved");
      });
    }

    function handleTap(tile, row) {
      if (block.dataset.disabled === "true") return;
      const selected = block.querySelector(".wj-tile.wj-selected");
      if (!selected) {
        tile.classList.add("wj-selected");
      } else if (selected === tile) {
        tile.classList.remove("wj-selected");
      } else if (selected.parentNode === row) {
        selected.classList.remove("wj-selected");
        swapNodes(selected, tile);
        flash([selected, tile]);
        row.dispatchEvent(new Event("wj-change", { bubbles: true }));
      } else {
        // Different word: move the selection to this tile
        selected.classList.remove("wj-selected");
        tile.classList.add("wj-selected");
      }
    }

    function onPointerDown(e, tile, row) {
      if (block.dataset.disabled === "true") return;
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();

      const startX = e.clientX;
      const startY = e.clientY;
      const rect0 = tile.getBoundingClientRect();
      const grabX = startX - rect0.left;
      const grabY = startY - rect0.top;
      let dragging = false;

      const movable = () => Array.from(row.querySelectorAll("button.wj-tile"));

      function positionTile(px, py) {
        // Place the tile under the pointer, relative to where the layout puts it now
        tile.style.transform = "";
        const r = tile.getBoundingClientRect();
        // in full screen the activity may be zoomed: translate() is in zoomed px
        const z = tile.currentCSSZoom || 1;
        tile.style.transform = `translate(${(px - grabX - r.left) / z}px, ${(py - grabY - r.top) / z}px) scale(1.08)`;
      }

      // Listen on the document: moving the tile in the DOM would drop pointer capture
      function onMove(ev) {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!dragging) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
          dragging = true;
          clearSelection(block);
          tile.classList.add("wj-dragging");
        }

        // Find the nearest other movable tile and drop before/after it
        const others = movable().filter((t) => t !== tile);
        let best = null;
        let bestDist = Infinity;
        others.forEach((t) => {
          const r = t.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const d = Math.hypot(ev.clientX - cx, ev.clientY - cy);
          if (d < bestDist) { bestDist = d; best = { t, cx }; }
        });
        if (best) {
          // Only movable tiles are candidates, so a drop can never land inside
          // the locked (kept) first/last letters.
          const ref = ev.clientX < best.cx ? best.t : best.t.nextElementSibling;
          if (ref !== tile && ref !== tile.nextElementSibling) {
            if (ref) row.insertBefore(tile, ref);
            else row.appendChild(tile);
          }
        }
        positionTile(ev.clientX, ev.clientY);
      }

      function onUp(ev) {
        if (ev.pointerId !== e.pointerId) return;
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
        tile.style.transform = "";
        tile.classList.remove("wj-dragging");
        if (dragging) {
          flash([tile]);
          row.dispatchEvent(new Event("wj-change", { bubbles: true }));
        }
        else handleTap(tile, row);
      }

      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    }
  }
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each wordjumble activity (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "wordjumble";
  const SKIP_INSIDE = "";
  const SELECTOR = ".wordjumble-block";
  const ZOOM_STEP = 0.15, ZOOM_MIN = 0.8, ZOOM_MAX = 2.5, ZOOM_START = 1.25;

  const ICON_EXPAND = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 6V1.5H6M10 1.5h4.5V6M14.5 10v4.5H10M6 14.5H1.5V10"/></svg>';
  const ICON_SHRINK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 1.5V6H1.5M14.5 6H10V1.5M10 14.5V10h4.5M1.5 10H6v4.5"/></svg>';

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function button(className, html, title) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = PREFIX + "-fs-btn " + className;
    b.innerHTML = html;
    if (title) b.title = title;
    return b;
  }

  function addFullscreen(block) {
    if (block.dataset.fsReady) return;
    if (SKIP_INSIDE && block.parentElement && block.parentElement.closest(SKIP_INSIDE)) return;
    block.dataset.fsReady = "true";

    const state = { on: false, pseudo: false, zoom: ZOOM_START };

    const toolbar = document.createElement("div");
    toolbar.className = PREFIX + "-fs-toolbar";
    const btnSmaller = button(PREFIX + "-fs-zoom", "A−", "Smaller");
    const btnBigger = button(PREFIX + "-fs-zoom", "A+", "Bigger");
    const btnFull = button(PREFIX + "-fs-toggle", "");
    toolbar.append(btnSmaller, btnBigger, btnFull);
    block.prepend(toolbar);
    // some activities rebuild their contents (e.g. Reset): keep the toolbar first
    new MutationObserver(() => {
      if (block.firstElementChild !== toolbar) block.prepend(toolbar);
    }).observe(block, { childList: true });

    function applyZoom() {
      block.style.setProperty("--" + PREFIX + "-fs-zoom", state.zoom);
      btnSmaller.disabled = state.zoom <= ZOOM_MIN + 1e-9;
      btnBigger.disabled = state.zoom >= ZOOM_MAX - 1e-9;
    }

    function setOn(on) {
      state.on = on;
      if (!on) state.pseudo = false;
      block.classList.toggle(PREFIX + "-is-fullscreen", on);
      block.classList.toggle(PREFIX + "-is-pseudo", on && state.pseudo);
      document.documentElement.classList.toggle("rtd-fs-lock",
        !!document.querySelector("[class*='-is-pseudo']"));
      btnFull.innerHTML = on ? ICON_SHRINK + "<span>Exit full screen</span>"
        : ICON_EXPAND + "<span>Full screen</span>";
      btnFull.setAttribute("aria-pressed", on ? "true" : "false");
      btnFull.title = on ? "Back to the normal page (Esc)" : "Fill the screen with this activity";
      if (on) block.scrollTop = 0;
      applyZoom();
    }

    function enterPseudo() {
      state.pseudo = true;
      setOn(true);
    }

    function enter() {
      const request = block.requestFullscreen || block.webkitRequestFullscreen;
      if (!request) { enterPseudo(); return; }
      try {
        const result = request.call(block);
        if (result && result.catch) result.catch(enterPseudo);
      } catch (error) {
        enterPseudo();
      }
    }

    function exit() {
      if (fullscreenElement() === block) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else if (state.pseudo) {
        setOn(false);
      }
    }

    btnFull.addEventListener("click", () => (state.on ? exit() : enter()));
    btnSmaller.addEventListener("click", () => {
      state.zoom = Math.max(ZOOM_MIN, Math.round((state.zoom - ZOOM_STEP) * 100) / 100);
      applyZoom();
    });
    btnBigger.addEventListener("click", () => {
      state.zoom = Math.min(ZOOM_MAX, Math.round((state.zoom + ZOOM_STEP) * 100) / 100);
      applyZoom();
    });

    function onChange() {
      if (state.pseudo) return;
      const on = fullscreenElement() === block;
      if (on !== state.on) setOn(on);
    }
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && state.pseudo) exit();
    });

    // "Back to top" etc. scroll the page to the block; in full screen the
    // block itself is what scrolls, so go to its top instead.
    const nativeScrollIntoView = block.scrollIntoView;
    block.scrollIntoView = function (options) {
      if (state.on) block.scrollTo({ top: 0, behavior: "smooth" });
      else nativeScrollIntoView.call(block, options);
    };

    setOn(false);
  }

  function init() {
    document.querySelectorAll(SELECTOR).forEach(addFullscreen);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
