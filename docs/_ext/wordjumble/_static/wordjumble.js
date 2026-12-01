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
        tile.style.transform = `translate(${px - grabX - r.left}px, ${py - grabY - r.top}px) scale(1.08)`;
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
