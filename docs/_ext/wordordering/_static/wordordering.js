document.addEventListener("DOMContentLoaded", () => {
  const containers = document.querySelectorAll(".ordering-container.sentence-inline-container");

  containers.forEach(container => {
    const block = container.closest(".wordordering-block, .ordering-block");
    if (!block) return;

    const btnScore = block.querySelector(".ordering-btn-score");
    const btnContinue = block.querySelector(".ordering-btn-continue");
    const btnSolution = block.querySelector(".ordering-btn-solution");
    const btnReset = block.querySelector(".ordering-btn-reset");
    const feedbackBadge = block.querySelector(".ordering-feedback-badge");
    const initialHTML = container.innerHTML;

    const noReorder = container.dataset.noReorder === "true";

    function shuffleLines() {
      if (noReorder) return;

      const lines = Array.from(container.querySelectorAll(".ordering-line"));
      for (let i = lines.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        container.appendChild(lines[j]);
      }
    }

    function clearFeedback() {
      if (feedbackBadge) {
        feedbackBadge.style.display = "none";
        feedbackBadge.textContent = "";
      }
      if (btnContinue) btnContinue.style.display = "none";
      if (btnScore) btnScore.disabled = false;

      const lines = container.querySelectorAll(".ordering-line");
      lines.forEach(line => {
        line.classList.remove("correct-line", "incorrect-line");
      });
    }

    function initPuzzleEvents() {
      const lines = container.querySelectorAll(".ordering-line");

      lines.forEach(line => {
        line.addEventListener("dragstart", (e) => {
          if (line.classList.contains("disabled")) return;
          clearFeedback();
          line.classList.add("dragging");
          e.dataTransfer.effectAllowed = "move";
        });

        line.addEventListener("dragend", () => {
          line.classList.remove("dragging");
        });
      });

      // Multi-row Flexbox Drag & Drop Algorithm
      container.addEventListener("dragover", (e) => {
        e.preventDefault();
        const draggingItem = container.querySelector(".dragging");
        if (!draggingItem) return;

        const siblings = Array.from(container.querySelectorAll(".ordering-line:not(.dragging)"));

        // Find closest sibling based on 2D geometric center proximity
        const nextSibling = siblings.reduce((closest, sibling) => {
          const box = sibling.getBoundingClientRect();

          // Check if cursor is roughly within the row height bounds of the chip
          const inSameRow = e.clientY >= box.top && e.clientY <= box.bottom;

          if (inSameRow) {
            const offset = e.clientX - (box.left + box.width / 2);
            if (offset < 0 && offset > closest.offset) {
              return { offset: offset, element: sibling };
            }
          } else if (e.clientY < box.top) {
            // Target elements on lower rows if mouse pointer is above them
            if (closest.element === null || box.top < closest.top) {
              return { offset: -Infinity, element: sibling, top: box.top };
            }
          }

          return closest;
        }, { offset: -Infinity, element: null, top: Infinity }).element;

        if (nextSibling) {
          container.insertBefore(draggingItem, nextSibling);
        } else {
          container.appendChild(draggingItem);
        }
      });
    }

    // 1. Scoring Engine
    if (btnScore) {
      btnScore.addEventListener("click", () => {
        btnScore.disabled = true;

        const currentLines = Array.from(container.querySelectorAll(".ordering-line"));
        const totalLines = currentLines.length;
        let correctCount = 0;

        currentLines.forEach((line, index) => {
          const correctIdx = parseInt(line.dataset.correctIdx, 10);

          line.classList.remove("correct-line", "incorrect-line");
          if (correctIdx === index) {
            line.classList.add("correct-line");
            correctCount++;
          } else {
            line.classList.add("incorrect-line");
          }
        });

        const finalPercentage = Math.round((correctCount / totalLines) * 100);
        if (feedbackBadge) {
          feedbackBadge.style.display = "inline-flex";
          feedbackBadge.className = "ordering-feedback-badge";

          if (finalPercentage === 100) {
            feedbackBadge.textContent = `✓ Perfect! ${correctCount}/${totalLines} (${finalPercentage}%)`;
            feedbackBadge.classList.add("high");
            if (btnContinue) btnContinue.style.display = "none";
          } else {
            if (btnContinue) btnContinue.style.display = "inline-flex";

            if (finalPercentage >= 50) {
              feedbackBadge.textContent = `⚠ Getting Close! ${correctCount}/${totalLines} (${finalPercentage}%)`;
              feedbackBadge.classList.add("medium");
            } else {
              feedbackBadge.textContent = `✕ Keep Trying! ${correctCount}/${totalLines} (${finalPercentage}%)`;
              feedbackBadge.classList.add("low");
            }
          }
        }
      });
    }

    // 2. Continue Engine
    if (btnContinue) {
      btnContinue.addEventListener("click", () => {
        clearFeedback();
        if (btnSolution) btnSolution.disabled = false;
      });
    }

    // 3. Solution Engine
    if (btnSolution) {
      btnSolution.addEventListener("click", () => {
        const currentLines = Array.from(container.querySelectorAll(".ordering-line"));

        currentLines.sort((a, b) => {
          return parseInt(a.dataset.correctIdx, 10) - parseInt(b.dataset.correctIdx, 10);
        });

        currentLines.forEach(line => {
          container.appendChild(line);
          line.classList.add("disabled", "correct-line");
          line.classList.remove("incorrect-line");
          line.setAttribute("draggable", "false");
        });

        if (btnScore) btnScore.disabled = true;
        btnSolution.disabled = true;

        if (btnContinue) btnContinue.style.display = "none";

        if (feedbackBadge) {
          feedbackBadge.style.display = "inline-flex";
          feedbackBadge.textContent = "ℹ Solution Displayed";
          feedbackBadge.className = "ordering-feedback-badge medium";
        }
      });
    }

    // 4. Reset Engine
    if (btnReset) {
      btnReset.addEventListener("click", () => {
        container.innerHTML = initialHTML;
        if (feedbackBadge) {
          feedbackBadge.style.display = "none";
          feedbackBadge.textContent = "";
        }
        if (btnContinue) btnContinue.style.display = "none";

        if (btnScore) btnScore.disabled = false;
        if (btnSolution) btnSolution.disabled = false;

        shuffleLines();
        initPuzzleEvents();
      });
    }

    shuffleLines();
    initPuzzleEvents();
  });
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each wordordering activity (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "wordordering";
  const SKIP_INSIDE = "";
  const SELECTOR = ".ordering-container.sentence-inline-container";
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
