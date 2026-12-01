document.addEventListener("DOMContentLoaded", function () {

    function getSubQuestion(element) {
        return element.closest(".sq-subquestion");
    }

    function getContainer(element) {
        return element.closest(".sq-container");
    }

    // ========================================================
    // 1. SHOW / HIDE MODEL ANSWER & Self-Grading
    // ========================================================
    document.addEventListener("click", function (event) {
        const toggleButton = event.target.closest(".sq-toggle-ans-btn");
        if (!toggleButton) return;

        const subQuestion = getSubQuestion(toggleButton);
        if (!subQuestion) return;

        const drawers = subQuestion.querySelectorAll(".sq-answer-drawer");
        const selfGrade = subQuestion.querySelector(".sq-self-grade");

        if (drawers.length === 0) {
            console.warn("Structured Question: no answer drawer found.");
            return;
        }

        const shouldShow = drawers[0].classList.contains("hidden");

        drawers.forEach(function (drawer) {
            if (shouldShow) {
                drawer.classList.remove("hidden");
            } else {
                drawer.classList.add("hidden");
            }
        });

        if (selfGrade) {
            if (shouldShow) {
                selfGrade.classList.remove("hidden");
            } else {
                selfGrade.classList.add("hidden");
            }
        }

        if (shouldShow) {
            toggleButton.textContent = "Hide Model Answer & Self-Grading";
            toggleButton.classList.add("active");
            toggleButton.setAttribute("aria-expanded", "true");
        } else {
            toggleButton.textContent = "Show Model Answer & Self-Grading";
            toggleButton.classList.remove("active");
            toggleButton.setAttribute("aria-expanded", "false");
        }
    });

    // ========================================================
    // 2. SELF-GRADING
    // ========================================================
    document.addEventListener("click", function (event) {
        const scoreButton = event.target.closest(".sq-score-btn");
        if (!scoreButton) return;

        const subQuestion = getSubQuestion(scoreButton);
        if (!subQuestion) return;

        const scoreButtons = subQuestion.querySelectorAll(".sq-score-btn");
        scoreButtons.forEach(function (button) {
            button.classList.remove("active");
        });

        scoreButton.classList.add("active");

        const score = parseInt(scoreButton.dataset.score, 10);
        if (Number.isNaN(score)) {
            console.warn("Structured Question: invalid score.", scoreButton.dataset.score);
            return;
        }

        subQuestion.dataset.userScore = String(score);
        updateContainerScore(subQuestion);
    });

    // ========================================================
    // 3. UPDATE TOTAL SCORE
    // ========================================================
    function updateContainerScore(element) {
        const container = getContainer(element);
        if (!container) return;

        let totalScore = 0;
        const subQuestions = container.querySelectorAll(".sq-subquestion");

        subQuestions.forEach(function (subQuestion) {
            const score = subQuestion.dataset.userScore;
            if (score !== undefined && score !== "") {
                const numericScore = parseInt(score, 10);
                if (!Number.isNaN(numericScore)) {
                    totalScore += numericScore;
                }
            }
        });

        const tracker = container.querySelector(".sq-user-score");
        if (tracker) {
            tracker.textContent = String(totalScore);
        }
    }

    // ========================================================
    // 4. INITIALISE SCORE TRACKERS
    // ========================================================
    document.querySelectorAll(".sq-container").forEach(function (container) {
        const subQuestions = container.querySelectorAll(".sq-subquestion");

        subQuestions.forEach(function (subQuestion) {
            if (subQuestion.dataset.userScore === undefined) {
                subQuestion.dataset.userScore = "0";
            }
        });

        updateContainerScore(container);
    });

    // ========================================================
    // 5. TEXTAREA SYNC FOR PRINT
    // Synchronizes textarea content to the DOM so browser print
    // engine correctly captures student responses.
    // ========================================================
    document.addEventListener("input", function (event) {
        if (event.target.classList.contains("sq-textarea")) {
            event.target.textContent = event.target.value;
        }
    });

    // ========================================================
    // 6. KEYBOARD ACCESSIBILITY
    // ========================================================
    document.addEventListener("keydown", function (event) {
        if (!event.target.classList.contains("sq-score-btn")) return;

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.target.click();
        }
    });
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each sq activity (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "sq";
  const SKIP_INSIDE = "";
  const SELECTOR = ".sq-container";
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
