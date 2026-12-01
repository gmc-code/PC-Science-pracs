document.addEventListener("DOMContentLoaded", () => {
  const containers = document.querySelectorAll(".ordering-container");

  containers.forEach(container => {
    const block = container.closest(".ordering-block");
    const completedCodeBlock = block.querySelector(".ordering-completed-code");

    const btnScore = block.querySelector(".ordering-btn-score");
    const btnContinue = block.querySelector(".ordering-btn-continue");
    const btnSolution = block.querySelector(".ordering-btn-solution");
    const btnReset = block.querySelector(".ordering-btn-reset");
    const feedbackBadge = block.querySelector(".ordering-feedback-badge");
    const initialHTML = container.innerHTML;

    const noReorder = container.dataset.noReorder === "true";

    const isFixed = line => line.classList.contains("ordering-fixed");
    const correctIdxOf = line => parseInt(line.dataset.correctIdx, 10);

    // Places the movable lines (in the order given) around the fixed lines,
    // which always stay in their correct slots. Only touches the DOM if the
    // resulting order differs from what is already displayed.
    function applyLayout(movableOrder) {
      const current = Array.from(container.querySelectorAll(".ordering-line"));
      const slots = new Array(current.length).fill(null);

      current.filter(isFixed).forEach(line => {
        const idx = correctIdxOf(line);
        if (idx >= 0 && idx < slots.length && !slots[idx]) slots[idx] = line;
      });

      let next = 0;
      for (let i = 0; i < slots.length; i++) {
        if (!slots[i]) slots[i] = movableOrder[next++];
      }

      const changed = slots.some((line, i) => line !== current[i]);
      if (changed) slots.forEach(line => container.appendChild(line));
    }

    // Helper to dynamically shuffle the movable lines and ensure the result
    // is not identical to the correct order (fixed lines stay where they are)
    function shuffleLines() {
      if (noReorder) return;

      const lines = Array.from(container.querySelectorAll(".ordering-line"))
        .filter(line => !isFixed(line));
      if (lines.length <= 1) return;

      let isIdentical = true;
      let attempts = 0;

      while (isIdentical && attempts < 50) {
        // Perform Fisher-Yates Shuffle
        for (let i = lines.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const temp = lines[i];
          lines[i] = lines[j];
          lines[j] = temp;
        }

        // Movable lines are in the correct order when their correct_idx ascends
        isIdentical = lines.every((line, index) => {
          return index === 0 || correctIdxOf(lines[index - 1]) < correctIdxOf(line);
        });

        attempts++;
      }

      applyLayout(lines);
    }

    // Helper to clear evaluation styles and feedback
    function clearFeedback() {
      feedbackBadge.style.display = "none";
      feedbackBadge.textContent = "";
      if (btnContinue) btnContinue.style.display = "none";
      const lines = container.querySelectorAll(".ordering-line");
      lines.forEach(line => {
        line.classList.remove("correct-line", "incorrect-line");
      });

      // Ensure completed code block is hidden during active user attempts
      if (completedCodeBlock) {
        completedCodeBlock.style.display = "none";
      }
    }

    // Initializes dragging mechanics and click-to-indent listeners on the lines
    function initPuzzleEvents() {
      const lines = container.querySelectorAll(".ordering-line");

      lines.forEach(line => {
        // Fixed lines cannot be dragged or re-indented
        if (isFixed(line)) return;

        // Drag Handling Events
        line.addEventListener("dragstart", (e) => {
          if (line.classList.contains("disabled")) return;
          clearFeedback();
          line.classList.add("dragging");
          e.dataTransfer.effectAllowed = "move";
        });

        line.addEventListener("dragend", () => {
          line.classList.remove("dragging");
        });

        // Indentation Control Events
        const btnIncrease = line.querySelector(".indent-btn.increase");
        const btnDecrease = line.querySelector(".indent-btn.decrease");

        if (btnIncrease) {
          btnIncrease.addEventListener("click", () => {
            if (line.classList.contains("disabled")) return;
            clearFeedback();
            let currentIndent = parseInt(line.dataset.currentIndent || "0", 10);
            currentIndent++;
            line.dataset.currentIndent = currentIndent;
            line.style.setProperty("--indent-level", currentIndent);
          });
        }

        if (btnDecrease) {
          btnDecrease.addEventListener("click", () => {
            if (line.classList.contains("disabled")) return;
            clearFeedback();
            let currentIndent = parseInt(line.dataset.currentIndent || "0", 10);
            if (currentIndent > 0) {
              currentIndent--;
              line.dataset.currentIndent = currentIndent;
              line.style.setProperty("--indent-level", currentIndent);
            }
          });
        }
      });
    }

    // Drag Sorting Over Container Area (registered once; survives Reset).
    // The dragged line is slotted among the other movable lines, then the
    // fixed lines are kept pinned to their own positions.
    container.addEventListener("dragover", (e) => {
      e.preventDefault();
      const draggingItem = container.querySelector(".dragging");
      if (!draggingItem) return;

      const movable = Array.from(
        container.querySelectorAll(".ordering-line:not(.dragging)")
      ).filter(line => !isFixed(line));

      const nextIndex = movable.findIndex(sibling => {
        const box = sibling.getBoundingClientRect();
        return e.clientY <= box.top + box.height / 2;
      });

      if (nextIndex === -1) {
        movable.push(draggingItem);
      } else {
        movable.splice(nextIndex, 0, draggingItem);
      }

      applyLayout(movable);
    });

    // 1. Scoring Engine Mechanics
    if (btnScore) {
      btnScore.addEventListener("click", () => {
        // Disable Check button immediately upon score calculation
        btnScore.disabled = true;

        const currentLines = Array.from(container.querySelectorAll(".ordering-line"));
        let totalLines = 0;
        let correctCount = 0;

        currentLines.forEach((line, index) => {
          // Fixed lines are given, so they are not marked or scored
          if (isFixed(line)) return;
          totalLines++;

          const correctIdx = parseInt(line.dataset.correctIdx, 10);
          const correctIndent = parseInt(line.dataset.correctIndent, 10);
          const currentIndent = parseInt(line.dataset.currentIndent, 10);

          line.classList.remove("correct-line", "incorrect-line");
          if (correctIdx === index && correctIndent === currentIndent) {
            line.classList.add("correct-line");
            correctCount++;
          } else {
            line.classList.add("incorrect-line");
          }
        });

        const finalPercentage = totalLines === 0
          ? 100
          : Math.round((correctCount / totalLines) * 100);
        feedbackBadge.style.display = "inline-flex";
        feedbackBadge.className = "ordering-feedback-badge";

        if (finalPercentage === 100) {
          feedbackBadge.textContent = `✓ Perfect! ${correctCount}/${totalLines} (${finalPercentage}%)`;
          feedbackBadge.classList.add("high");
          if (btnContinue) btnContinue.style.display = "none";

          // Show completed code block ONLY when student gets 100% on their own
          if (completedCodeBlock) {
            completedCodeBlock.style.display = "block";
          }
        } else {
          if (btnContinue) btnContinue.style.display = "inline-flex";

          if (completedCodeBlock) {
            completedCodeBlock.style.display = "none";
          }

          if (finalPercentage >= 50) {
            feedbackBadge.textContent = `⚠ Getting Close! ${correctCount}/${totalLines} (${finalPercentage}%)`;
            feedbackBadge.classList.add("medium");
          } else {
            feedbackBadge.textContent = `✕ Keep Trying! ${correctCount}/${totalLines} (${finalPercentage}%)`;
            feedbackBadge.classList.add("low");
          }
        }
      });
    }

    // 2. Continue Engine Mechanics
    if (btnContinue) {
      btnContinue.addEventListener("click", () => {
        clearFeedback();
        if (btnScore) btnScore.disabled = false;
        if (btnSolution) btnSolution.disabled = false; // Re-enable solution button on Continue
      });
    }

    // 3. Solution Engine Mechanics
    if (btnSolution) {
      btnSolution.addEventListener("click", () => {
        const currentLines = Array.from(container.querySelectorAll(".ordering-line"));

        currentLines.sort((a, b) => {
          return parseInt(a.dataset.correctIdx, 10) - parseInt(b.dataset.correctIdx, 10);
        });

        currentLines.forEach(line => {
          container.appendChild(line);

          const targetIndent = line.dataset.correctIndent;
          line.dataset.currentIndent = targetIndent;
          line.style.setProperty("--indent-level", targetIndent);

          line.classList.add("disabled");
          line.classList.remove("incorrect-line");
          // Fixed lines keep their own colour rather than turning green
          if (!isFixed(line)) line.classList.add("correct-line");
          line.setAttribute("draggable", "false");
        });

        // Disable Check and Solution buttons after displaying solution
        if (btnScore) btnScore.disabled = true;
        btnSolution.disabled = true;

        if (btnContinue) btnContinue.style.display = "none";

        feedbackBadge.style.display = "inline-flex";
        feedbackBadge.textContent = "ℹ Solution Displayed";
        feedbackBadge.className = "ordering-feedback-badge medium";

        if (completedCodeBlock) {
          completedCodeBlock.style.display = "none";
        }
      });
    }

    // 4. Reset Engine Mechanics
    if (btnReset) {
      btnReset.addEventListener("click", () => {
        container.innerHTML = initialHTML;
        feedbackBadge.style.display = "none";
        feedbackBadge.textContent = "";
        if (btnContinue) btnContinue.style.display = "none";

        // Re-enable Check and Solution buttons on Reset
        if (btnScore) btnScore.disabled = false;
        if (btnSolution) btnSolution.disabled = false;

        if (completedCodeBlock) {
          completedCodeBlock.style.display = "none";
        }

        shuffleLines();
        initPuzzleEvents();
      });
    }

    shuffleLines();
    initPuzzleEvents();
  });
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each ordering activity (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "ordering";
  const SKIP_INSIDE = "";
  const SELECTOR = ".ordering-container:not(.sentence-inline-container)";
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
