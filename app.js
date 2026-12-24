(function () {
  "use strict";

  var activeTab = "all";

  function trimText(value) {
    return String(value || "").replace(/^\s+|\s+$/g, "");
  }

  function toArray(nodeList) {
    return Array.prototype.slice.call(nodeList || []);
  }

  function getText(el) {
    return (el.textContent || "").toLowerCase();
  }

  function hasClass(el, className) {
    return el.classList && el.classList.contains(className);
  }

  function getDirectChildrenByClass(parent, className) {
    var result = [];
    var children = parent.children || [];
    for (var i = 0; i < children.length; i++) {
      if (hasClass(children[i], className)) {
        result.push(children[i]);
      }
    }
    return result;
  }

  function setTabButtons(tabId) {
    var buttons = toArray(document.querySelectorAll("#section-tabs .tab-btn"));
    buttons.forEach(function (btn) {
      var isActive = btn.getAttribute("data-tab") === tabId;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });
  }

  function resetPanelVisibility(panel) {
    panel.hidden = false;
    toArray(panel.querySelectorAll(".doc-subsection, .hotkey-group, .doc-list > li, .hotkey-table tbody tr, .doc-paragraph")).forEach(function (el) {
      el.hidden = false;
    });
  }

  function filterPanelByQuery(panel, query) {
    var titleEl = panel.querySelector(".doc-section-title");
    var titleMatch = titleEl && getText(titleEl).indexOf(query) !== -1;

    if (titleMatch) {
      resetPanelVisibility(panel);
      return true;
    }

    var anyVisibleInPanel = false;

    // Filter direct paragraphs
    getDirectChildrenByClass(panel, "doc-paragraph").forEach(function (p) {
      var hit = getText(p).indexOf(query) !== -1;
      p.hidden = !hit;
      if (hit) anyVisibleInPanel = true;
    });

    // Filter direct list items
    getDirectChildrenByClass(panel, "doc-list").forEach(function (list) {
      toArray(list.children).forEach(function (li) {
        if (li.tagName !== "LI") return;
        var hit = getText(li).indexOf(query) !== -1;
        li.hidden = !hit;
        if (hit) anyVisibleInPanel = true;
      });
    });

    // Filter subsections
    toArray(panel.querySelectorAll(".doc-subsection")).forEach(function (sub) {
      var subTitle = sub.querySelector(".doc-subsection-title");
      var subTitleHit = subTitle && getText(subTitle).indexOf(query) !== -1;
      var subHasHit = subTitleHit;

      if (subTitleHit) {
        toArray(sub.querySelectorAll(".doc-list > li, .doc-paragraph")).forEach(function (el) {
          el.hidden = false;
        });
      } else {
        var pillHit = false;
        toArray(sub.querySelectorAll(".model-pill, .model-mini-card")).forEach(function (pill) {
          if (getText(pill).indexOf(query) !== -1) pillHit = true;
        });

        toArray(sub.querySelectorAll(".doc-paragraph")).forEach(function (p) {
          var hit = getText(p).indexOf(query) !== -1;
          p.hidden = !hit;
          if (hit) subHasHit = true;
        });

        toArray(sub.querySelectorAll(".doc-list > li")).forEach(function (li) {
          var hit = getText(li).indexOf(query) !== -1;
          li.hidden = !hit;
          if (hit) subHasHit = true;
        });

        if (pillHit) subHasHit = true;
      }

      sub.hidden = !subHasHit;
      if (subHasHit) anyVisibleInPanel = true;
    });

    // Filter hotkey groups & table rows
    toArray(panel.querySelectorAll(".hotkey-group")).forEach(function (group) {
      var groupTitle = group.querySelector(".hotkey-group-title");
      var groupTitleHit = groupTitle && getText(groupTitle).indexOf(query) !== -1;
      var rows = toArray(group.querySelectorAll("tbody tr"));
      var groupHasHit = false;

      rows.forEach(function (row) {
        var hit = groupTitleHit || getText(row).indexOf(query) !== -1;
        row.hidden = !hit;
        if (hit) groupHasHit = true;
      });

      group.hidden = !groupHasHit;
      if (groupHasHit) anyVisibleInPanel = true;
    });

    panel.hidden = !anyVisibleInPanel;
    return anyVisibleInPanel;
  }

  function applyFilters() {
    var searchInput = document.getElementById("search-input");
    var searchClear = document.getElementById("search-clear");
    var statusEl = document.getElementById("explorer-status");
    var emptyEl = document.getElementById("search-empty");
    var emptyQueryEl = document.getElementById("search-empty-query");
    var panels = toArray(document.querySelectorAll("#section-content .doc-section"));

    var rawQuery = searchInput ? trimText(searchInput.value) : "";
    var query = rawQuery.toLowerCase();

    if (searchClear) {
      searchClear.hidden = rawQuery.length === 0;
    }

    var visibleCount = 0;

    panels.forEach(function (panel) {
      var panelId = panel.getAttribute("data-panel");

      if (!query) {
        resetPanelVisibility(panel);
        var show = activeTab === "all" || activeTab === panelId;
        panel.hidden = !show;
        if (show) visibleCount += 1;
      } else {
        if (filterPanelByQuery(panel, query)) {
          visibleCount += 1;
        }
      }
    });

    if (query) {
      statusEl.hidden = false;
      statusEl.textContent = "Tìm thấy " + visibleCount + " nhóm chức năng khớp với \"" + rawQuery + "\".";
      emptyEl.hidden = visibleCount > 0;
      if (emptyQueryEl) emptyQueryEl.textContent = rawQuery;
    } else {
      statusEl.hidden = true;
      emptyEl.hidden = true;
    }
  }

  function activateTab(tabId, shouldScroll) {
    var searchInput = document.getElementById("search-input");
    activeTab = tabId || "all";
    if (searchInput) {
      searchInput.value = "";
    }
    setTabButtons(activeTab);
    applyFilters();

    if (shouldScroll) {
      var target = document.getElementById("chi-tiet");
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    }
  }

  function init() {
    // Tab buttons
    toArray(document.querySelectorAll("#section-tabs .tab-btn")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activateTab(btn.getAttribute("data-tab"), false);
      });
    });

    // Navbar shortcut links targeting a specific tab (e.g. Phím tắt)
    toArray(document.querySelectorAll("[data-nav-tab]")).forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        activateTab(link.getAttribute("data-nav-tab"), true);
      });
    });

    // Live search
    var searchInput = document.getElementById("search-input");
    var searchClear = document.getElementById("search-clear");

    if (searchInput) {
      searchInput.addEventListener("input", applyFilters);
    }

    if (searchClear && searchInput) {
      searchClear.addEventListener("click", function () {
        searchInput.value = "";
        applyFilters();
        searchInput.focus();
      });
    }

    applyFilters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
