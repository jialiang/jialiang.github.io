var afterFcpExecuted = false;
var fcpHardTimeout = setTimeout(afterFcp, 1000);
var fcpObserver;

window.loadedInForeground = !document.hidden;

function afterFcp() {
  if (afterFcpExecuted) return;
  else afterFcpExecuted = true;

  clearTimeout(fcpHardTimeout);

  if (fcpObserver) fcpObserver.disconnect();

  var deferrableStyles = document.createElement("link");
  deferrableStyles.id = "deferrable-styles";
  deferrableStyles.rel = "stylesheet";
  deferrableStyles.href = "./index.css";

  // Sections have no height until this stylesheet loads, so Lotus measures again then.
  deferrableStyles.addEventListener("load", window.requestLotusUpdate);

  var deferrableDarkStyles = document.createElement("link");
  deferrableDarkStyles.id = "deferrable-dark-styles";
  deferrableDarkStyles.rel = "stylesheet";
  deferrableDarkStyles.href = "./index-dark.css";

  if (window.currentTheme !== "dark" && window.currentTheme !== "lotus") {
    deferrableDarkStyles.media = window.disabledMedia;
  }

  var criticalStyles = document.getElementById("critical-styles");

  criticalStyles.parentNode.insertBefore(deferrableStyles, criticalStyles.nextSibling);
  criticalStyles.parentNode.insertBefore(deferrableDarkStyles, deferrableStyles.nextSibling);

  var mainScript = document.createElement("script");
  mainScript.src = "./index.js";
  mainScript.defer = true;

  document.body.appendChild(mainScript);
}

function initLotusSections() {
  var lotus = document.getElementById("lotus");
  var backgrounds = document.querySelectorAll("#lotus img");

  var projects = document.getElementById("projects");
  var faq = document.getElementById("me");

  var isActive = false;
  var isBackgroundCompleted = false;
  var isFrameRequested = false;
  var isFirstRequest = true;

  function updateSection() {
    isFrameRequested = false;

    if (!isActive) return;

    // A section counts as reached once its top passes the middle of the screen.
    var line = innerHeight / 2;
    var section = "red";

    // getBoundingClientRect().top returns 0 if element is hidden
    // so need to check height first
    var projectsBox = projects.getBoundingClientRect();
    if (projectsBox.height > 0 && projectsBox.top <= line) section = "blue";

    var faqBox = faq.getBoundingClientRect();
    if (faqBox.height > 0 && faqBox.top <= line) section = "plain";

    if (lotus.className !== section) lotus.className = section;
  }

  function requestUpdate() {
    // The stylesheet can load before the images have, and the fade must wait for them.
    if (!isActive || !isBackgroundCompleted || isFrameRequested) return;

    isFrameRequested = true;

    if (!isFirstRequest) {
      requestAnimationFrame(updateSection);
      return;
    }

    isFirstRequest = false;

    // first RAF prepares image drawn at 0.01 opacity
    // second RAF begins animation
    requestAnimationFrame(function () {
      requestAnimationFrame(updateSection);
    });
  }

  function start() {
    addEventListener("scroll", requestUpdate);
    addEventListener("resize", requestUpdate);

    isFirstRequest = true;
    requestUpdate();
  }

  function stop() {
    removeEventListener("scroll", requestUpdate);
    removeEventListener("resize", requestUpdate);

    lotus.className = "";
  }

  function prepareToStart() {
    var completedBackgrounds = 0;

    function signalCompleted() {
      completedBackgrounds += 1;

      if (completedBackgrounds !== backgrounds.length) return;

      isBackgroundCompleted = true;

      if (isActive) start();
    }

    for (var i = 0; i < backgrounds.length; i++) {
      var background = backgrounds[i];

      if (background.complete) {
        signalCompleted();
        continue;
      }

      background.onload = signalCompleted;
      background.onerror = signalCompleted;
    }
  }

  window.updateLotusSections = function () {
    var isLotus = window.currentTheme === "lotus";

    if (isLotus === isActive) return;

    isActive = isLotus;

    if (isActive) prepareToStart();
    else stop();
  };

  window.requestLotusUpdate = requestUpdate;

  window.updateLotusSections();
}

initLotusSections();

if (
  typeof PerformanceObserver === "function" &&
  PerformanceObserver.supportedEntryTypes.includes("paint")
) {
  fcpObserver = new PerformanceObserver(function (entries) {
    if (entries.getEntriesByName("first-contentful-paint")[0]) afterFcp();
  });

  fcpObserver.observe({ type: "paint", buffered: true });
} else {
  window.addEventListener("load", afterFcp);
}
