function isPrefersReducedMotion() {
  if (window.matchMedia) return window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return false;
}

function initProjectNav() {
  var projectList = document.querySelector("#projects ul");

  var move = function (direction) {
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize);

    var scrollLeft = projectList.scrollLeft;
    var halfWidth = innerWidth / 2;

    var cardSize = rem * 20;

    var middlePosition = scrollLeft + halfWidth;
    var cardNearestToMiddle = Math.floor(middlePosition / cardSize);

    var cardToScrollTo = cardNearestToMiddle + direction;
    var whitespaceToCenterCard = halfWidth - cardSize / 2;

    var scrollTo = cardToScrollTo * cardSize - whitespaceToCenterCard;

    if (projectList.scrollTo && !isPrefersReducedMotion()) {
      projectList.scrollTo({
        top: 0,
        left: scrollTo,
        behavior: "smooth",
      });
    } else {
      projectList.scrollLeft = scrollTo;
    }
  };

  var leftButton = document.querySelector("#projects .left-arrow");
  var rightButton = document.querySelector("#projects .right-arrow");

  leftButton.addEventListener("click", function () {
    move(-1);
  });
  rightButton.addEventListener("click", function () {
    move(1);
  });
}

function initFlowerSpin() {
  var flower = document.querySelector("#me .flower-1");
  var spin = 1;

  if (!flower || isPrefersReducedMotion()) return;

  flower.addEventListener("click", function () {
    flower.className = "flower-1 spin-" + spin;
    spin = spin === 1 ? 2 : 1;
  });
}

function initLotusSections() {
  var lotus = document.getElementById("lotus");
  var backgrounds = document.querySelectorAll("#lotus img");

  var projects = document.getElementById("projects");
  var faq = document.getElementById("me");

  var deferrableStyles = document.getElementById("deferrable-styles");

  var isActive = false;
  var isFrameRequested = false;

  function updateSection() {
    isFrameRequested = false;

    if (!isActive) return;

    // A section counts as reached once its top passes the middle of the screen.
    var line = innerHeight / 2;
    var section = "red";

    // getBoundingClientRect().top returns 0 if element is hidden
    // so need to check height first
    var projectsBox = projects.getBoundingClientRect();
    if (projectsBox.height === 0) return;
    if (projectsBox.top <= line) section = "blue";

    var faqBox = faq.getBoundingClientRect();
    if (faqBox.top <= line) section = "plain";

    if (lotus.className !== section) lotus.className = section;
  }

  function requestUpdate() {
    if (isFrameRequested) return;

    isFrameRequested = true;
    requestAnimationFrame(updateSection);
  }

  function start() {
    addEventListener("scroll", requestUpdate);
    addEventListener("resize", requestUpdate);

    deferrableStyles.addEventListener("load", requestUpdate);

    // requestUpdate has RAF too
    // first RAF prepares image drawn at 0.01 opacity
    // second RAF begins animation
    requestAnimationFrame(requestUpdate);
  }

  function stop() {
    removeEventListener("scroll", requestUpdate);
    removeEventListener("resize", requestUpdate);

    deferrableStyles.removeEventListener("load", requestUpdate);

    lotus.className = "";
  }

  function prepareToStart() {
    var completedBackgrounds = 0;

    function signalCompleted() {
      completedBackgrounds += 1;

      if (isActive && completedBackgrounds === backgrounds.length) start();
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

  window.updateLotusSections();
}

function initThemeToggle() {
  var radioButtons = document.querySelectorAll("#theme-toggle input");
  var systemDarkMode = null;

  if (window.matchMedia) systemDarkMode = window.matchMedia("(prefers-color-scheme: dark)");

  var localStorageTheme = localStorage.getItem("theme");
  var systemTheme = "light";
  var currentTheme = "";

  if (systemDarkMode && systemDarkMode.matches) systemTheme = "dark";

  if (window.isValidTheme(localStorageTheme)) currentTheme = localStorageTheme;
  else currentTheme = systemTheme;

  window.setTheme(currentTheme);

  var paperTile = new Image();
  paperTile.src = "/* lotus-paper-tile */";

  // Firefox redraws the Lotus backgrounds if paper tile is decoded mid-draw,
  // so decode here first
  function decodePaperTile(onDecoded) {
    if (!paperTile.decode) return onDecoded();

    paperTile.decode().then(onDecoded, onDecoded);
  }

  for (var i = 0; i < radioButtons.length; i++) {
    if (radioButtons[i].value === currentTheme) radioButtons[i].checked = true;

    radioButtons[i].onchange = function (e) {
      var radioButton = e.target;
      var value = radioButton.value;

      localStorage.setItem("theme", value);

      if (value !== "lotus") {
        window.setTheme(value);
        return;
      }

      decodePaperTile(function () {
        // Another theme may have been picked while the tile was decoding.
        if (radioButton.checked) window.setTheme(value);
      });
    };
  }

  if (systemDarkMode && systemDarkMode.addEventListener) {
    systemDarkMode.addEventListener("change", function (e) {
      var localStorageTheme = localStorage.getItem("theme");

      // Valid local Storage theme overrides system theme
      if (window.isValidTheme(localStorageTheme)) {
        window.setTheme(localStorageTheme);
        return;
      }

      if (e.matches) {
        document.querySelector("input[value='dark']").checked = true;
        window.setTheme("dark");
      } else {
        document.querySelector("input[value='light']").checked = true;
        window.setTheme("light");
      }
    });
  }
}

function initFaqToggle() {
  var questions = document.querySelectorAll(".question");

  var setQuestionExpanded = function (question, isExpanded) {
    question.setAttribute("data-expanded", isExpanded);
    question.firstElementChild.setAttribute("aria-expanded", isExpanded);
  };

  for (var i = 0; i < questions.length; i++) {
    questions[i].onclick = function (e) {
      var question = e.currentTarget;

      setQuestionExpanded(question, question.getAttribute("data-expanded") === "false");
    };
  }

  var expandAll = document.querySelector(".expand");
  var collapseAll = document.querySelector(".collapse");

  expandAll.onclick = function () {
    for (var j = 0; j < questions.length; j++) setQuestionExpanded(questions[j], true);
  };

  collapseAll.onclick = function () {
    for (var j = 0; j < questions.length; j++) setQuestionExpanded(questions[j], false);
  };
}

function initLoadImages() {
  function loadImages() {
    var lazyImages = document.querySelectorAll("img[loading=lazy]");
    var i = 0;

    function loadImage() {
      var img = lazyImages[i];
      i += 1;

      if (!img) {
        window.loadOtherThemeImages();
        return;
      }

      if (img.complete) {
        img.removeAttribute("loading");
        loadImage();

        return;
      }

      img.onload = loadImage;
      img.onerror = loadImage;

      img.removeAttribute("loading");
    }

    loadImage();
  }

  if (document.readyState === "complete") loadImages();
  else window.addEventListener("load", loadImages);
}

function initPerformanceLogs() {
  if (
    !window.loadedInForeground ||
    typeof performance !== "object" ||
    typeof performance.getEntries !== "function"
  ) {
    return;
  }

  var logs = [];

  function createLog(name, doneAt, duration) {
    var message = name + " done at " + Math.round(doneAt) + "ms";

    if (duration != null) message += " (took&nbsp;" + Math.round(duration) + "ms).";
    else message += ".";

    logs.push(message);
  }

  function appendLogs() {
    document.getElementById("logs").innerHTML = logs.join("<br />");
  }

  var entries = performance.getEntries();

  var htmlEntry;
  var paintEntry;

  entries.forEach(function (entry) {
    if (entry.entryType === "navigation") htmlEntry = entry;
    else if (performance.timing) htmlEntry = performance.timing;

    if (entry.name === "first-contentful-paint") paintEntry = entry;
  });

  if (htmlEntry) {
    var navigationStart = htmlEntry.navigationStart || 0;

    var domainLookupStart = htmlEntry.domainLookupStart - navigationStart;
    var domainLookupEnd = htmlEntry.domainLookupEnd - navigationStart;

    var htmlResponseEnd = htmlEntry.responseEnd - navigationStart;

    var domainLookupDuration = domainLookupEnd - domainLookupStart;
    var htmlFetchDuration = htmlResponseEnd - domainLookupStart;

    createLog("DNS lookup", domainLookupEnd, domainLookupDuration);
    createLog("HTML fetch", htmlResponseEnd, htmlFetchDuration);
  }

  if (paintEntry) {
    var fcpTime = paintEntry.startTime;

    createLog("First contentful paint", fcpTime);
  }

  if (!paintEntry && htmlEntry && htmlEntry.msFirstPaint) {
    var fpTime = htmlEntry.msFirstPaint - htmlEntry.navigationStart;

    createLog("First paint", fpTime);
  }

  if (typeof requestAnimationFrame !== "function") appendLogs();
  else requestAnimationFrame(appendLogs);
}

function initClock() {
  var now = new Date();

  var hours = now.getHours() % 12;
  var minutes = now.getMinutes();
  var seconds = now.getSeconds();

  var hourRotation = -216000 * ((hours * 60 + minutes) / (12 * 60));
  var minuteRotation = -3600 * (minutes / 60);
  var secondRotation = -60 * (seconds / 60);

  document.querySelector(".hour").style.animationDelay = hourRotation + "s";
  document.querySelector(".minute").style.animationDelay = minuteRotation + "s";
  document.querySelector(".second").style.animationDelay = secondRotation + "s";
}

initProjectNav();
initFlowerSpin();
initLotusSections();
initThemeToggle();
initFaqToggle();
initLoadImages();
initPerformanceLogs();
initClock();
