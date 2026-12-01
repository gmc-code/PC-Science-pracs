document.addEventListener("DOMContentLoaded", () => {
  const blocks = Array.from(document.querySelectorAll(".fillin-block"))
  if (blocks.length === 0) return

  // Resets validation UI elements and inputs inside a block
  function initBlock(block) {
    block.querySelectorAll(".fillin-inline-feedback").forEach(badge => {
      badge.textContent = ""
      badge.className = "fillin-inline-feedback"
    })

    block.querySelectorAll(".fillin-input").forEach(input => {
      input.value = ""
      input.disabled = false
      input.classList.remove("correct", "incorrect")
    })

    // Re-enable score button on reset
    const scoreBtn = block.querySelector(".fillin-btn-score")
    if (scoreBtn) {
      scoreBtn.disabled = false
    }
  }

  // Initial Run
  blocks.forEach(b => initBlock(b))

  // Build Control Panel Toolbar for each block
  blocks.forEach(block => {
    const panel = document.createElement("div")
    panel.className = "fillin-global-panel"

    const btnScore = document.createElement("button")
    btnScore.type = "button"
    btnScore.className = "fillin-btn-score"
    btnScore.textContent = "Check"

    const btnReset = document.createElement("button")
    btnReset.type = "button"
    btnReset.className = "fillin-btn-reset"
    btnReset.textContent = "Reset"

    const scoreBadge = document.createElement("span")
    scoreBadge.className = "fillin-output"
    scoreBadge.style.display = "none"

    panel.appendChild(btnScore)
    panel.appendChild(btnReset)
    panel.appendChild(scoreBadge)
    block.appendChild(panel)

    // Allow pressing "Enter" inside any input to submit answers
    block.querySelectorAll(".fillin-input").forEach(input => {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !btnScore.disabled) {
          btnScore.click()
        }
      })
    })

    // 1. Scoring Validation Event Listener
    btnScore.addEventListener("click", () => {
      const inputs = block.querySelectorAll(".fillin-input")
      let totalGaps = inputs.length
      let correctGaps = 0

      inputs.forEach(input => {
        const userVal = input.value.trim()
        const expectedValue = input.dataset.correct.trim()
        const isCaseSensitive = input.dataset.caseSensitive === "true"

        const feedbackBadge = input.nextElementSibling

        let isCorrect = false
        if (isCaseSensitive) {
          isCorrect = (userVal === expectedValue)
        } else {
          isCorrect = (userVal.toLowerCase() === expectedValue.toLowerCase())
        }

        if (isCorrect) {
          input.classList.add("correct")
          feedbackBadge.textContent = " ✓"
          feedbackBadge.className = "fillin-inline-feedback text-correct"
          correctGaps++
        } else {
          input.classList.add("incorrect")
          feedbackBadge.textContent = ` ✕ (Ans: ${expectedValue})`
          feedbackBadge.className = "fillin-inline-feedback text-incorrect"
        }
        input.disabled = true
      })

      // Render Bottom Score Box
      scoreBadge.textContent = `Score: ${correctGaps} / ${totalGaps}`
      scoreBadge.style.display = "inline-block"
      scoreBadge.className = "fillin-output"

      const percent = totalGaps === 0 ? 0 : correctGaps / totalGaps
      if (percent >= 0.8) scoreBadge.classList.add("high")
      else if (percent >= 0.5) scoreBadge.classList.add("medium")
      else scoreBadge.classList.add("low")

      // Disable Check button visually & functionally
      btnScore.disabled = true
    })

    // 2. Reset Button Click Listener
    btnReset.addEventListener("click", () => {
      initBlock(block)
      scoreBadge.textContent = ""
      scoreBadge.style.display = "none"
      scoreBadge.className = "fillin-output"
    })
  })
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each fillin block (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "fillin";
  const SKIP_INSIDE = ".quizgroup-block";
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
    document.querySelectorAll("." + PREFIX + "-block").forEach(addFullscreen);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
