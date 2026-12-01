document.addEventListener("DOMContentLoaded", () => {
  const blocks = Array.from(document.querySelectorAll(".cloze-block"))
  if (blocks.length === 0) return

  let draggedElement = null

  blocks.forEach(block => {
    // Look directly inside the current cloze block for its dedicated code container
    const completedCodeBlock = block.querySelector(".cloze-completed-code")

    const draggables = block.querySelectorAll(".cloze-draggable")
    const dropzones = block.querySelectorAll(".cloze-dropzone")
    const bank = block.querySelector(".cloze-wordbank-tray")
    const btnScore = block.querySelector(".cloze-btn-score")
    const btnReset = block.querySelector(".cloze-btn-reset")
    const scoreBadge = block.querySelector(".cloze-output")

    // Active selection state for click-to-click within this cloze block instance
    let activeSelection = null

    function clearSelection() {
      if (activeSelection) {
        activeSelection.classList.remove("selected")
        activeSelection = null
      }
    }

    // Helper: Put back existing token in zone to word bank tray
    function returnTokenToBank(zone) {
      const existingToken = zone.querySelector(".cloze-dropped-token")
      if (existingToken) {
        const putBackItem = Array.from(block.querySelectorAll(".cloze-draggable")).find(
          d => d.dataset.word === existingToken.dataset.word && d.style.display === "none"
        )
        if (putBackItem) {
          putBackItem.style.display = "inline-block"
          putBackItem.classList.remove("selected")
        }
      }
    }

    // Helper: Place a selected/dragged element into a target drop zone
    function placeInZone(zone, item) {
      if (zone.classList.contains("disabled")) return

      // Return any item currently occupying this slot
      returnTokenToBank(zone)

      // Place new token (built via DOM so quotes/&/< in answers are safe)
      const token = document.createElement("span")
      token.className = "cloze-dropped-token"
      token.dataset.word = item.dataset.word
      token.textContent = item.textContent
      zone.replaceChildren(token)

      zone.classList.add("occupied")
      zone.classList.remove("hovered", "correct", "incorrect")
      item.style.display = "none"

      clearSelection()
    }

    // --- 1. Setup Draggable & Clickable Word Items ---
    draggables.forEach(draggable => {
      draggable.addEventListener("dragstart", (e) => {
        clearSelection()
        draggedElement = draggable
        e.dataTransfer.setData("text/plain", draggable.dataset.word)
        draggable.classList.add("dragging")
      })

      draggable.addEventListener("dragend", () => {
        draggable.classList.remove("dragging")
        draggedElement = null
      })

      draggable.addEventListener("click", (e) => {
        e.stopPropagation()

        if (activeSelection === draggable) {
          clearSelection()
          return
        }

        clearSelection()
        activeSelection = draggable
        draggable.classList.add("selected")
      })
    })

    // --- 2. Setup Drop Zones ---
    dropzones.forEach(zone => {
      zone.addEventListener("dragover", (e) => {
        e.preventDefault()
        zone.classList.add("hovered")
      })

      zone.addEventListener("dragleave", () => {
        zone.classList.remove("hovered")
      })

      zone.addEventListener("drop", (e) => {
        e.preventDefault()
        zone.classList.remove("hovered")
        if (!draggedElement || zone.classList.contains("disabled")) return
        placeInZone(zone, draggedElement)
      })

      zone.addEventListener("click", (e) => {
        if (activeSelection && !zone.classList.contains("disabled")) {
          e.stopPropagation()
          placeInZone(zone, activeSelection)
        }
      })

      zone.addEventListener("dblclick", (e) => {
        e.stopPropagation()
        if (zone.classList.contains("disabled")) return
        returnTokenToBank(zone)
        zone.innerHTML = "Drop here"
        zone.classList.remove("occupied", "correct", "incorrect")
        clearSelection()
      })
    })

    // --- 3. Setup Word Bank Tray Drop/Click Target ---
    if (bank) {
      bank.addEventListener("dragover", (e) => e.preventDefault())

      bank.addEventListener("drop", (e) => {
        e.preventDefault()
        if (!draggedElement) return
        draggedElement.style.display = "inline-block"
      })

      bank.addEventListener("click", () => {
        if (activeSelection) {
          activeSelection.style.display = "inline-block"
          clearSelection()
        }
      })
    }

    block.addEventListener("click", () => {
      clearSelection()
    })

    // --- 4. Section Evaluation Logic ---
    if (btnScore) {
      btnScore.addEventListener("click", () => {
        clearSelection()
        let correctGaps = 0
        const totalGaps = dropzones.length

        dropzones.forEach(zone => {
          zone.classList.add("disabled")
          const token = zone.querySelector(".cloze-dropped-token")

          const expected = zone.dataset.correct ? zone.dataset.correct.trim() : ""
          const actual = token ? token.dataset.word.trim() : ""

          const wrapper = zone.closest(".cloze-wrapper")
          const feedback = wrapper ? wrapper.querySelector(".cloze-inline-feedback") : null

          zone.classList.remove("correct", "incorrect")

          if (actual === expected) {
            zone.classList.add("correct")
            if (feedback) {
              feedback.textContent = " ✓ Correct!"
              feedback.className = "cloze-inline-feedback text-correct"
            }
            correctGaps++
          } else {
            zone.classList.add("incorrect")
            if (feedback) {
              feedback.textContent = ` ✕ (Ans: ${zone.dataset.correct})`
              feedback.className = "cloze-inline-feedback text-incorrect"
            }
          }
        })

        if (scoreBadge) {
          scoreBadge.textContent = `Score: ${correctGaps} / ${totalGaps}`
          scoreBadge.style.display = "inline-block"
          scoreBadge.classList.remove("high", "medium", "low")

          const percent = totalGaps === 0 ? 0 : correctGaps / totalGaps
          if (percent >= 0.8) scoreBadge.classList.add("high")
          else if (percent >= 0.5) scoreBadge.classList.add("medium")
          else scoreBadge.classList.add("low")

          // Reveal code block ONLY if 100% score is achieved in THIS specific block
          if (completedCodeBlock) {
            completedCodeBlock.style.display = (percent === 1) ? "block" : "none"
          }
        }

        // Visually disable the score button after scoring
        btnScore.disabled = true
      })
    }

    // --- 5. Section Reset Logic ---
    if (btnReset) {
      btnReset.addEventListener("click", () => {
        clearSelection()
        if (scoreBadge) scoreBadge.style.display = "none"

        // Hide completed code block on reset for this specific block
        if (completedCodeBlock) {
          completedCodeBlock.style.display = "none"
        }

        dropzones.forEach(zone => {
          zone.innerHTML = "Drop here"
          zone.className = "cloze-dropzone"

          const wrapper = zone.closest(".cloze-wrapper")
          const feedback = wrapper ? wrapper.querySelector(".cloze-inline-feedback") : null
          if (feedback) {
            feedback.textContent = ""
            feedback.className = "cloze-inline-feedback"
          }
        })

        draggables.forEach(d => {
          d.style.display = "inline-block"
          d.classList.remove("selected")
        })

        // Re-enable the score button when resetting
        if (btnScore) btnScore.disabled = false
      })
    }
  })
})

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each cloze block (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "cloze";
  const SKIP_INSIDE = ".clozegroup-block, .quizgroup-block";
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
