document.addEventListener("DOMContentLoaded", () => {
  const groupBlocks = Array.from(document.querySelectorAll(".clozegroup-block"));

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  function shuffleQuestions(group) {
    const container = group.querySelector(".clozegroup-questions-container");
    if (!container) return;

    const blocks = Array.from(container.querySelectorAll(".cloze-block"));
    if (blocks.length <= 1) return;

    shuffleArray(blocks);
    blocks.forEach((b) => container.appendChild(b));
  }

  groupBlocks.forEach((group) => {
    // Hide individual panel controls inside cloze questions
    const individualPanels = group.querySelectorAll(".cloze-global-panel");
    individualPanels.forEach((panel) => panel.remove());

    const allOriginalBlocks = Array.from(group.querySelectorAll(".cloze-block"));
    if (allOriginalBlocks.length === 0) return;

    const numQAttr = group.dataset.numQuestions;
    const numQuestionsTarget = numQAttr ? parseInt(numQAttr, 10) : null;

    let activeBlocks = [];
    let currentIndex = 0;
    let isWizardMode = true;
    let isQuizStarted = false;
    let activePollTimer = null;

    const progressCount = group.querySelector(".clozegroup-progress-count");
    const progressBarFill = group.querySelector(".clozegroup-progress-bar-fill");
    const scoreValue = group.querySelector(".clozegroup-score-value");
    const totalValue = group.querySelector(".clozegroup-total-value");
    const btnStart = group.querySelector(".clozegroup-btn-start");
    const btnToggle = group.querySelector(".clozegroup-btn-toggle");
    const btnCheck = group.querySelector(".clozegroup-btn-check");
    const btnReset = group.querySelector(".clozegroup-btn-reset");
    const chkInstantFeedback = group.querySelector(".clozegroup-toggle-instant-feedback");

    const navBars = group.querySelectorAll(".clozegroup-nav-bar");
    const bottomBar = group.querySelector(".clozegroup-bottom-bar");
    const btnScrollTop = group.querySelector(".clozegroup-btn-scroll-top");

    const btnsFirst = Array.from(group.querySelectorAll(".clozegroup-btn-first"));
    const btnsPrev = Array.from(group.querySelectorAll(".clozegroup-btn-prev"));
    const btnsNext = Array.from(group.querySelectorAll(".clozegroup-btn-next"));
    const btnsLast = Array.from(group.querySelectorAll(".clozegroup-btn-last"));

    const currentIdxSpans = group.querySelectorAll(".clozegroup-current-idx");
    const totalIdxSpans = group.querySelectorAll(".clozegroup-total-idx");

    function getTotalGapsInActiveSubset() {
      let total = 0;
      activeBlocks.forEach((block) => {
        total += block.querySelectorAll(".cloze-dropzone").length;
      });
      return total;
    }

    function isZoneFilled(zone) {
      const rawText = zone.textContent.trim().replace(/^Drop here$/i, "");
      const hasChild = zone.children.length > 0 || zone.querySelector("*") !== null;
      const hasDataWord = zone.dataset && zone.dataset.word && zone.dataset.word.trim().length > 0;
      return hasChild || rawText.length > 0 || hasDataWord;
    }

    function isBlockFullyAnswered(block) {
      const dropzones = Array.from(block.querySelectorAll(".cloze-dropzone"));
      return dropzones.length > 0 && dropzones.every((zone) => isZoneFilled(zone));
    }

    function updateQuestionSubsetAndHeaders() {
      if (group.dataset.shuffleQuestions === "true" || numQuestionsTarget) {
        shuffleQuestions(group);
      }

      const currentDOMBlocks = Array.from(group.querySelectorAll(".cloze-block"));

      if (numQuestionsTarget && numQuestionsTarget < currentDOMBlocks.length) {
        activeBlocks = currentDOMBlocks.slice(0, numQuestionsTarget);
        const hiddenBlocks = currentDOMBlocks.slice(numQuestionsTarget);

        activeBlocks.forEach((b) => (b.dataset.activeQuestion = "true"));
        hiddenBlocks.forEach((b) => {
          delete b.dataset.activeQuestion;
          b.style.display = "none";
        });
      } else {
        activeBlocks = currentDOMBlocks;
        activeBlocks.forEach((b) => (b.dataset.activeQuestion = "true"));
      }

      activeBlocks.forEach((block, index) => {
        let header = block.querySelector(".clozegroup-question-header");
        if (!header) {
          header = document.createElement("div");
          header.className = "clozegroup-question-header";
          block.prepend(header);
        }
        header.textContent = `Cloze Task ${index + 1}`;
      });

      const totalGaps = getTotalGapsInActiveSubset();
      if (totalValue) totalValue.textContent = totalGaps;
      totalIdxSpans.forEach((span) => (span.textContent = activeBlocks.length));
    }

    function lockAllGaps() {
      activeBlocks.forEach((block) => {
        const dropzones = block.querySelectorAll(".cloze-dropzone");
        dropzones.forEach((z) => z.classList.add("disabled"));
      });
    }

    function unlockAllGaps() {
      activeBlocks.forEach((block) => {
        const dropzones = block.querySelectorAll(".cloze-dropzone");
        dropzones.forEach((z) => z.classList.remove("disabled"));
      });
    }

    function setCheckboxesLock(locked) {
      if (chkInstantFeedback) chkInstantFeedback.disabled = locked;
    }

    function renderView() {
      if (isWizardMode) {
        group.setAttribute("data-view-mode", "wizard");
        activeBlocks.forEach((block, i) => {
          block.style.display = i === currentIndex ? "block" : "none";
        });

        navBars.forEach((bar) => (bar.style.display = "flex"));
        if (bottomBar) bottomBar.style.display = "none";

        currentIdxSpans.forEach((span) => (span.textContent = currentIndex + 1));

        const isAtStart = currentIndex === 0;
        const isAtEnd = currentIndex === activeBlocks.length - 1;

        btnsFirst.forEach((btn) => (btn.disabled = isAtStart));
        btnsPrev.forEach((btn) => (btn.disabled = isAtStart));
        btnsNext.forEach((btn) => (btn.disabled = isAtEnd));
        btnsLast.forEach((btn) => (btn.disabled = isAtEnd));

        if (btnToggle) btnToggle.textContent = "All Q Mode";
      } else {
        group.setAttribute("data-view-mode", "all");
        activeBlocks.forEach((block) => {
          block.style.display = "block";
        });

        navBars.forEach((bar) => (bar.style.display = "none"));
        if (bottomBar) bottomBar.style.display = "flex";

        if (btnToggle) btnToggle.textContent = "1 Q Mode";
      }
    }

    function clearBlockValidation(block) {
      const dropzones = block.querySelectorAll(".cloze-dropzone");
      dropzones.forEach((zone) => {
        zone.classList.remove("correct", "incorrect");
        const wrapper = zone.closest(".cloze-wrapper");
        const feedback = wrapper ? wrapper.querySelector(".cloze-inline-feedback") : null;
        if (feedback) {
          feedback.textContent = "";
          feedback.className = "cloze-inline-feedback";
        }
      });
      const completedCodeBlock = block.querySelector(".cloze-completed-code");
      if (completedCodeBlock) completedCodeBlock.style.display = "none";
    }

    function evaluateBlock(block, isInstant = false) {
      const dropzones = Array.from(block.querySelectorAll(".cloze-dropzone"));

      if (isInstant && !isBlockFullyAnswered(block)) {
        clearBlockValidation(block);
        return 0;
      }

      let correctCount = 0;

      dropzones.forEach((zone) => {
        const token = zone.querySelector(".cloze-dropped-token, .cloze-draggable") || zone.firstElementChild;
        const expected = zone.dataset.correct ? zone.dataset.correct.trim() : "";

        let actual = "";
        if (token && token.dataset && token.dataset.word) {
          actual = token.dataset.word.trim();
        } else if (token) {
          actual = token.textContent.trim();
        } else {
          actual = zone.textContent.trim().replace(/^Drop here$/i, "");
        }

        const wrapper = zone.closest(".cloze-wrapper");
        const feedback = wrapper ? wrapper.querySelector(".cloze-inline-feedback") : null;

        zone.classList.remove("correct", "incorrect");

        if (actual && actual === expected) {
          zone.classList.add("correct");
          correctCount++;
          if (feedback) {
            feedback.textContent = " ✓ Correct!";
            feedback.className = "cloze-inline-feedback text-correct";
          }
        } else if (actual) {
          zone.classList.add("incorrect");
          if (feedback) {
            feedback.textContent = ` ✕ (Ans: ${zone.dataset.correct})`;
            feedback.className = "cloze-inline-feedback text-incorrect";
          }
        }
      });

      const completedCodeBlock = block.querySelector(".cloze-completed-code");
      if (completedCodeBlock) {
        const is100Percent = dropzones.length > 0 && correctCount === dropzones.length;
        completedCodeBlock.style.display = is100Percent ? "block" : "none";
      }

      return correctCount;
    }

    function updateGroupStats() {
      const totalGaps = getTotalGapsInActiveSubset();
      const isChecked = group.dataset.groupChecked === "true";
      const isInstantFeedback = chkInstantFeedback && chkInstantFeedback.checked;

      if (!isQuizStarted && !isChecked) {
        activeBlocks.forEach((block) => clearBlockValidation(block));
        if (progressCount) progressCount.textContent = "0%";
        if (progressBarFill) progressBarFill.style.width = "0%";
        if (scoreValue) scoreValue.textContent = "0";
        return;
      }

      let filledGaps = 0;
      let totalCorrect = 0;

      activeBlocks.forEach((block) => {
        const dropzones = Array.from(block.querySelectorAll(".cloze-dropzone"));

        dropzones.forEach((zone) => {
          if (isZoneFilled(zone)) filledGaps++;
        });

        if (isChecked) {
          totalCorrect += evaluateBlock(block, false);
        } else if (isInstantFeedback) {
          totalCorrect += evaluateBlock(block, true);
        } else {
          clearBlockValidation(block);
        }
      });

      const percentage = totalGaps > 0 ? Math.round((filledGaps / totalGaps) * 100) : 0;

      if (progressCount) progressCount.textContent = `${percentage}%`;
      if (progressBarFill) progressBarFill.style.width = `${percentage}%`;

      if (scoreValue) {
        scoreValue.textContent = (isChecked || isInstantFeedback) ? totalCorrect : "0";
      }
    }

    function triggerShortPolling() {
      if (activePollTimer) clearInterval(activePollTimer);
      let count = 0;
      activePollTimer = setInterval(() => {
        updateGroupStats();
        count++;
        if (count > 50) {
          clearInterval(activePollTimer);
          activePollTimer = null;
        }
      }, 50);
    }

    function setupDropzoneObservers() {
      const dropzones = group.querySelectorAll(".cloze-dropzone");
      dropzones.forEach((zone) => {
        const observer = new MutationObserver(() => {
          updateGroupStats();
        });
        observer.observe(zone, { childList: true, subtree: true, attributes: false });
      });
    }

    function resetGroupState() {
      isQuizStarted = false;
      delete group.dataset.groupChecked;
      if (activePollTimer) clearInterval(activePollTimer);

      updateQuestionSubsetAndHeaders();

      const allBlocks = Array.from(group.querySelectorAll(".cloze-block"));
      allBlocks.forEach((block) => {
        const dropzones = block.querySelectorAll(".cloze-dropzone");
        dropzones.forEach((zone) => {
          zone.innerHTML = "Drop here";
          zone.className = "cloze-dropzone";
          const wrapper = zone.closest(".cloze-wrapper");
          const feedback = wrapper ? wrapper.querySelector(".cloze-inline-feedback") : null;
          if (feedback) {
            feedback.textContent = "";
            feedback.className = "cloze-inline-feedback";
          }
        });

        const draggables = block.querySelectorAll(".cloze-draggable");
        draggables.forEach((d) => {
          d.style.display = "inline-block";
          d.classList.remove("selected");
        });

        const completedCodeBlock = block.querySelector(".cloze-completed-code");
        if (completedCodeBlock) completedCodeBlock.style.display = "none";
      });

      if (btnCheck) btnCheck.disabled = true;
      if (btnStart) btnStart.disabled = false;
      if (scoreValue) scoreValue.textContent = "0";
      currentIndex = 0;
      renderView();
      updateGroupStats();
    }

    // Capture interaction attempt before test starts
    group.addEventListener(
      "click",
      (e) => {
        const target = e.target.closest(".cloze-draggable, .cloze-dropzone");
        if (target && !isQuizStarted) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true
    );

    // Initial setup
    setCheckboxesLock(false);
    resetGroupState();
    lockAllGaps();
    setupDropzoneObservers();

    // Event Handlers
    if (chkInstantFeedback) {
      chkInstantFeedback.addEventListener("change", updateGroupStats);
    }

    if (btnScrollTop) {
      btnScrollTop.addEventListener("click", () => {
        group.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    if (btnStart) {
      btnStart.addEventListener("click", () => {
        resetGroupState();
        isQuizStarted = true;

        activeBlocks.forEach((block) => clearBlockValidation(block));

        unlockAllGaps();
        setCheckboxesLock(true);
        btnStart.disabled = true;

        if (btnCheck) btnCheck.disabled = false;
      });
    }

    btnsFirst.forEach((btn) => btn.addEventListener("click", () => { currentIndex = 0; renderView(); }));
    btnsPrev.forEach((btn) => btn.addEventListener("click", () => { if (currentIndex > 0) { currentIndex--; renderView(); } }));
    btnsNext.forEach((btn) => btn.addEventListener("click", () => { if (currentIndex < activeBlocks.length - 1) { currentIndex++; renderView(); } }));
    btnsLast.forEach((btn) => btn.addEventListener("click", () => { currentIndex = activeBlocks.length - 1; renderView(); }));

    if (btnToggle) {
      btnToggle.addEventListener("click", () => {
        isWizardMode = !isWizardMode;
        renderView();
      });
    }

    if (btnCheck) {
      btnCheck.addEventListener("click", () => {
        if (!isQuizStarted) return;

        group.dataset.groupChecked = "true";
        setCheckboxesLock(false);
        if (btnStart) btnStart.disabled = false;
        btnCheck.disabled = true;
        lockAllGaps();
        updateGroupStats();
      });
    }

    if (btnReset) {
      btnReset.addEventListener("click", () => {
        isQuizStarted = false;
        setCheckboxesLock(false);
        if (btnStart) btnStart.disabled = false;
        resetGroupState();
        lockAllGaps();
      });
    }

    // Direct event listeners for user placement actions
    group.addEventListener("change", updateGroupStats);
    group.addEventListener("click", triggerShortPolling);
    group.addEventListener("drop", triggerShortPolling);
    group.addEventListener("dragend", triggerShortPolling);
    group.addEventListener("touchend", triggerShortPolling);
  });
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each clozegroup block (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "clozegroup";
  const SKIP_INSIDE = "";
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
