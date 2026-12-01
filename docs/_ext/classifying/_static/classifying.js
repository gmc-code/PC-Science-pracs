document.addEventListener("DOMContentLoaded", function () {
    const classificationBlocks = document.querySelectorAll(".classifying-block");

    // Helper function to dynamically shuffle rows in the browser
    function shuffleRows(container) {
        const rows = Array.from(container.querySelectorAll(".classifying-line"));

        // Fisher-Yates Shuffle algorithm
        for (let i = rows.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [rows[i], rows[j]] = [rows[j], rows[i]];
        }

        // Re-append elements in the new randomized order
        rows.forEach(row => container.appendChild(row));
    }

    classificationBlocks.forEach((block) => {
        const scoreBtn = block.querySelector(".classifying-btn-score");
        const solutionBtn = block.querySelector(".classifying-btn-solution");
        const resetBtn = block.querySelector(".classifying-btn-reset");
        const feedbackBadge = block.querySelector(".classifying-feedback-badge");
        const container = block.querySelector(".classifying-container");

        if (!scoreBtn || !resetBtn || !container) return;

        const shouldShuffle = container.getAttribute("data-shuffle") !== "false";

        // Run an initial shuffle right when the page finishes loading (if enabled)
        if (shouldShuffle) {
            shuffleRows(container);
        }

        // 1. Check Evaluation Logic
        scoreBtn.addEventListener("click", function () {
            block.dataset.disabled = "true";
            scoreBtn.disabled = true;

            const selects = block.querySelectorAll(".sorting-select");
            const rows = block.querySelectorAll(".classifying-line");

            let totalItems = selects.length;
            let correctCount = 0;
            let allAnswered = true;

            selects.forEach((select, idx) => {
                const parentRow = rows[idx];
                const selectedValue = select.value;
                const correctValue = select.getAttribute("data-correct-bin");

                if (selectedValue === "") {
                    allAnswered = false;
                }

                select.disabled = true;

                if (selectedValue === correctValue) {
                    correctCount++;
                    parentRow.classList.remove("incorrect-line");
                    parentRow.classList.add("correct-line");
                } else {
                    parentRow.classList.remove("correct-line");
                    parentRow.classList.add("incorrect-line");
                }
            });

            const scorePercentage = totalItems > 0 ? (correctCount / totalItems) * 100 : 0;

            feedbackBadge.classList.remove("high", "medium", "low");
            feedbackBadge.style.display = "inline-block";

            if (scorePercentage === 100) {
                feedbackBadge.textContent = `Perfect! ${correctCount}/${totalItems} Correct`;
                feedbackBadge.classList.add("high");
            } else if (scorePercentage >= 50) {
                feedbackBadge.textContent = `Getting Close! ${correctCount}/${totalItems} Correct`;
                feedbackBadge.classList.add("medium");
            } else {
                feedbackBadge.textContent = `Try Again! ${correctCount}/${totalItems} Correct`;
                feedbackBadge.classList.add("low");
            }

            if (!allAnswered) {
                feedbackBadge.textContent += " (Incomplete)";
            }
        });

        // 2. Solution Logic
        if (solutionBtn) {
            solutionBtn.addEventListener("click", function () {
                block.dataset.disabled = "true";
                scoreBtn.disabled = true;

                const selects = block.querySelectorAll(".sorting-select");
                const rows = block.querySelectorAll(".classifying-line");

                selects.forEach((select, idx) => {
                    const parentRow = rows[idx];
                    const correctValue = select.getAttribute("data-correct-bin");

                    select.value = correctValue;
                    select.disabled = true;

                    parentRow.classList.remove("incorrect-line");
                    parentRow.classList.add("correct-line");
                });

                feedbackBadge.classList.remove("medium", "low");
                feedbackBadge.classList.add("high");
                feedbackBadge.style.display = "inline-block";
                feedbackBadge.textContent = "Solution Revealed";
            });
        }

        // 3. Reset Layout Logic
        resetBtn.addEventListener("click", function () {
            block.dataset.disabled = "false";
            scoreBtn.disabled = false;

            const selects = block.querySelectorAll(".sorting-select");
            const rows = block.querySelectorAll(".classifying-line");

            selects.forEach((select) => {
                select.value = "";
                select.disabled = false;
            });

            rows.forEach((row) => {
                row.classList.remove("correct-line", "incorrect-line");
            });

            feedbackBadge.style.display = "none";
            feedbackBadge.textContent = "";
            feedbackBadge.classList.remove("high", "medium", "low");

            // Shuffle again if enabled
            if (shouldShuffle) {
                shuffleRows(container);
            }
        });
    });
})

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each classifying activity (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "classifying";
  const SKIP_INSIDE = "";
  const SELECTOR = ".classifying-block";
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
