document.addEventListener("DOMContentLoaded", () => {
  const blocks = Array.from(document.querySelectorAll(".multichoice-block"));
  if (blocks.length === 0) return;

  document.querySelectorAll(".multichoice-global-panel, .multichoice-control-panel").forEach(p => p.remove());

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  function assignLetters(choices) {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    choices.forEach((c, i) => {
      const span = c.querySelector(".multichoice-letter");
      if (span) span.textContent = letters[i] || "";
    });
  }

  // Preserve original HTML structure for resets
  blocks.forEach((block) => {
    if (!block.dataset.originalChoicesHTML) {
      block.dataset.originalChoicesHTML = Array.from(
        block.querySelectorAll(".multichoice-choice")
      )
        .map(c => c.outerHTML)
        .join("");
    }

    block.dataset.multichoiceShuffle = block.dataset.multichoiceShuffle === "false" ? "false" : "true";
    block.dataset.multichoiceLetters = block.dataset.multichoiceLetters === "false" ? "false" : "true";
    block.dataset.multichoiceSingle = block.dataset.multichoiceSingle === "false" ? "false" : "true";
    block.dataset.multichoiceTorf = block.dataset.multichoiceTorf === "true" ? "true" : "false";
  });

  blocks.forEach((block, blockIndex) => {
    let feedbackCheckedState = false;

    function initBlock() {
      block.querySelectorAll(".multichoice-choice, .multichoice-control-panel").forEach(n => n.remove());

      const container = document.createElement("div");
      container.innerHTML = block.dataset.originalChoicesHTML;

      let choices = Array.from(container.children);

      if (block.dataset.multichoiceTorf === "true") {
        choices.sort((a, b) => {
          const textA = a.innerText.trim().toLowerCase();
          const textB = b.innerText.trim().toLowerCase();
          const isTrueA = textA.startsWith("true") || textA.startsWith("t");
          const isTrueB = textB.startsWith("true") || textB.startsWith("t");
          return isTrueB - isTrueA;
        });
      } else if (block.dataset.multichoiceShuffle === "true") {
        shuffleArray(choices);
      }

      choices.forEach(c => block.appendChild(c));

      if (block.dataset.multichoiceLetters === "true") {
        assignLetters(choices);
      }

      const isSingle = block.dataset.multichoiceSingle === "true";
      const uniqueGroupToken = "mcq_" + blockIndex + "_" + Date.now();

      choices.forEach(choice => {
        choice.classList.remove(
          "multichoice-correct",
          "multichoice-incorrect",
          "multichoice-answer",
          "selected"
        );

        const input = choice.querySelector("input");
        if (input) {
          input.checked = false;
          input.disabled = false;
          if (isSingle) input.name = uniqueGroupToken;
        }

        const exp = choice.querySelector(".multichoice-explanation");
        if (exp) exp.style.display = "none";
      });

      choices.forEach(choice => {
        const input = choice.querySelector("input");
        if (!input) return;

        choice.style.cursor = "pointer";

        input.addEventListener("change", () => {
          if (isSingle) {
            choices.forEach(c => c.classList.remove("selected"));
            if (input.checked) choice.classList.add("selected");
          } else {
            choice.classList.toggle("selected", input.checked);
          }
        });

        choice.addEventListener("click", (e) => {
          if (input.disabled) return;
          if (e.target.closest("label")) return;

          input.checked = isSingle ? true : !input.checked;
          input.dispatchEvent(new Event("change"));
        });
      });

      buildPanelForBlock();
    }

    function buildPanelForBlock() {
      const panel = document.createElement("div");
      panel.className = "multichoice-control-panel";
      panel.style.display = "flex";
      panel.style.alignItems = "center";
      panel.style.gap = "0.8rem";

      const btnScore = document.createElement("button");
      btnScore.type = "button";
      btnScore.className = "multichoice-btn-score";
      btnScore.textContent = "Check";

      const btnReset = document.createElement("button");
      btnReset.type = "button";
      btnReset.className = "multichoice-btn-reset";
      btnReset.textContent = "Reset";

      const toggleWrapper = document.createElement("label");
      toggleWrapper.className = "multichoice-toggle-wrapper";
      toggleWrapper.style.display = "flex";
      toggleWrapper.style.alignItems = "center";
      toggleWrapper.style.gap = "0.4rem";
      toggleWrapper.style.cursor = "pointer";
      toggleWrapper.style.fontSize = "0.9em";
      toggleWrapper.style.userSelect = "none";

      const chkShowFeedback = document.createElement("input");
      chkShowFeedback.type = "checkbox";
      chkShowFeedback.checked = feedbackCheckedState;

      chkShowFeedback.addEventListener("change", () => {
        feedbackCheckedState = chkShowFeedback.checked;
      });

      const toggleLabel = document.createElement("span");
      toggleLabel.textContent = "Show feedback";

      toggleWrapper.append(chkShowFeedback, toggleLabel);

      const scoreBadge = document.createElement("span");
      scoreBadge.className = "multichoice-output";

      panel.append(btnScore, btnReset, toggleWrapper, scoreBadge);
      block.appendChild(panel);

      btnScore.onclick = () => {
        const choices = Array.from(block.querySelectorAll(".multichoice-choice"));
        const displayFeedback = chkShowFeedback.checked;
        let blockIsFullyCorrect = true;

        choices.forEach(c => {
          c.classList.remove("multichoice-correct", "multichoice-incorrect", "multichoice-answer");
          const isChecked = c.querySelector("input")?.checked || false;
          const isAnswerCorrect = c.dataset.correct === "true";

          if (isAnswerCorrect) {
            c.classList.add("multichoice-answer");
          }

          if (isChecked) {
            if (isAnswerCorrect) {
              c.classList.add("multichoice-correct");
            } else {
              c.classList.add("multichoice-incorrect");
              blockIsFullyCorrect = false;
            }
          } else {
            if (isAnswerCorrect) {
              blockIsFullyCorrect = false;
            }
          }

          // Toggle explanation visibility strictly for selected options when 'Show feedback' is checked
          const exp = c.querySelector(".multichoice-explanation");
          if (exp) {
            exp.style.display = (displayFeedback && isChecked) ? "block" : "none";
          }
        });

        block.querySelectorAll("input").forEach(i => {
          i.disabled = true;
        });

        btnScore.disabled = true;
        chkShowFeedback.disabled = true;
        toggleWrapper.style.opacity = "0.5";
        toggleWrapper.style.cursor = "not-allowed";

        scoreBadge.style.display = "inline-block";
        scoreBadge.classList.remove("high", "medium", "low");

        if (blockIsFullyCorrect) {
          scoreBadge.textContent = "Correct!";
          scoreBadge.classList.add("high");
        } else {
          scoreBadge.textContent = "Incorrect";
          scoreBadge.classList.add("low");
        }
      };

      btnReset.onclick = () => {
        initBlock();
      };
    }

    initBlock();
  });
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each multichoice block (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "multichoice";
  const SKIP_INSIDE = ".mcqgroup-block, .quizgroup-block";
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
