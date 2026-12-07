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

  var styleMenuProbe = document.querySelector(".style-menu-probe");
  var styleMenuSheets = [];
  var styleMenuPrefix = "style-menu-";

  function setSelectedTheme(theme) {
    for (var i = 0; i < radioButtons.length; i++) {
      radioButtons[i].checked = radioButtons[i].value === theme;
    }

    for (var j = 0; j < styleMenuSheets.length; j++) {
      styleMenuSheets[j].disabled = styleMenuSheets[j].id !== styleMenuPrefix + theme;
    }
  }

  function selectTheme(theme) {
    setSelectedTheme(theme);
    localStorage.setItem("theme", theme);

    if (theme !== "lotus") return window.setTheme(theme);

    // A tile decoded at page load doesn't stay decoded, so it is decoded again here.
    window.decodePaperTile(function () {
      var selectedRadioButton = document.querySelector("#theme-toggle input:checked");

      // Another theme may have been picked while the tile was decoding.
      if (selectedRadioButton.value === "lotus") window.setTheme("lotus");
    });
  }

  // Support stylesheet selector in Firefox and IE menu bar
  // Init in JavaScript to hide from noscript users
  function initStyleMenu() {
    var links = document.getElementById("style-menu-links");
    links.outerHTML = links.textContent.replace("/*", "").replace("*/", "");

    styleMenuSheets = document.querySelectorAll("link[title]");
    styleMenuProbe.addEventListener("transitionend", function () {
      var width = parseInt(getComputedStyle(styleMenuProbe).width, 10);
      var sheet = styleMenuSheets[width - 1];

      // No sheet sets the width when the menu turned every one of them off.
      if (!sheet) return;

      var theme = sheet.id.replace(styleMenuPrefix, "");
      var selectedRadioButton = document.querySelector("#theme-toggle input:checked");

      // Only update if change due to style menu and not radio button
      if (selectedRadioButton.value !== theme) selectTheme(theme);
    });
  }

  // currentTheme is only set where themes are supported.
  if (window.currentTheme) initStyleMenu();

  setSelectedTheme(currentTheme);

  for (var i = 0; i < radioButtons.length; i++) {
    radioButtons[i].onchange = function (e) {
      selectTheme(e.target.value);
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

      var systemTheme = e.matches ? "dark" : "light";

      setSelectedTheme(systemTheme);
      window.setTheme(systemTheme);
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
    typeof performance.getEntriesByType !== "function"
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

  // The old timing object counts from epoch, normalize to time origin's clock
  // so that it's consistent with PerformanceNavigationTiming
  function epochToOrigin(field) {
    if (performance.timing[field] == null) return 0;

    return performance.timing[field] - performance.timing.navigationStart;
  }

  // Old browsers like Safari before 15 have no navigation entry,
  // only the old timing object
  var navigationEntry = performance.getEntriesByType("navigation")[0] || {
    fetchStart: epochToOrigin("fetchStart"),
    domainLookupStart: epochToOrigin("domainLookupStart"),
    domainLookupEnd: epochToOrigin("domainLookupEnd"),
    responseEnd: epochToOrigin("responseEnd"),
  };

  var paintEntry = performance.getEntriesByName("first-contentful-paint")[0];

  // Firefox Android can set the time origin early due to bug,
  // so use fetchStart instead of navigationStart
  var fetchStart = navigationEntry.fetchStart;

  var domainLookupStart = navigationEntry.domainLookupStart - fetchStart;
  var domainLookupEnd = navigationEntry.domainLookupEnd - fetchStart;

  var htmlResponseEnd = navigationEntry.responseEnd - fetchStart;

  var domainLookupDuration = domainLookupEnd - domainLookupStart;
  var htmlFetchDuration = htmlResponseEnd - domainLookupStart;

  createLog("DNS lookup", domainLookupEnd, domainLookupDuration);
  createLog("HTML fetch", htmlResponseEnd, htmlFetchDuration);

  if (paintEntry) {
    var fcpTime = paintEntry.startTime - fetchStart;

    createLog("First contentful paint", fcpTime);
  }

  if (!paintEntry && performance.timing.msFirstPaint) {
    var fpTime = epochToOrigin("msFirstPaint") - fetchStart;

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
initThemeToggle();
initFaqToggle();
initLoadImages();
initPerformanceLogs();
initClock();
