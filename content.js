// Injected on demand via chrome.scripting.executeScript({ files: ["content.js"] }).
// READ-ONLY: never modifies the DOM, clicks, types or submits anything.
// The value of the final expression (the IIFE's return) is what executeScript returns.
(function () {
  const MAX_CONTEXT = 60000;
  const MAX_SELECTION = 5000;
  const host = location.hostname;

  const clean = (t) =>
    (t || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

  const textOf = (el) => clean(el.innerText || el.textContent || "");

  // Each strategy is a list of { sel, role }. role is a string or a function(el) -> string|null.
  // Strategies are tried in order; the first that yields turns wins.
  // If a site updates its markup, adjust the selectors here.
  function strategiesFor(h) {
    if (h === "claude.ai") {
      return [
        [
          { sel: '[data-testid="user-message"]', role: "User" },
          {
            sel: '[data-testid="assistant-message"], .font-claude-message, .font-claude-response',
            role: "Assistant",
          },
        ],
        [
          { sel: ".font-user-message", role: "User" },
          { sel: ".font-claude-message", role: "Assistant" },
        ],
      ];
    }
    if (h === "chatgpt.com" || h === "chat.openai.com") {
      const byAttr = (el) => {
        const r = el.getAttribute("data-message-author-role");
        return r === "user" ? "User" : r === "assistant" ? "Assistant" : null;
      };
      return [
        [{ sel: "[data-message-author-role]", role: byAttr }],
        [
          {
            sel: 'article[data-testid^="conversation-turn"]',
            role: (el) => {
              const inner = el.querySelector("[data-message-author-role]");
              return inner ? byAttr(inner) : null;
            },
          },
        ],
      ];
    }
    if (h === "gemini.google.com") {
      return [
        [
          { sel: "user-query", role: "User" },
          { sel: "model-response", role: "Assistant" },
        ],
        [
          { sel: ".query-text", role: "User" },
          { sel: "message-content, .model-response-text", role: "Assistant" },
        ],
        [
          { sel: '[class*="user-query"]', role: "User" },
          { sel: ".markdown", role: "Assistant" },
        ],
      ];
    }
    return [];
  }

  function extract(strategy) {
    const found = [];
    for (const { sel, role } of strategy) {
      let nodes = [];
      try {
        nodes = document.querySelectorAll(sel);
      } catch (e) {
        continue;
      }
      nodes.forEach((el) => {
        let r = null;
        try {
          r = typeof role === "function" ? role(el) : role;
        } catch (e) {}
        if (r) found.push({ el, role: r });
      });
    }
    // On-screen (document) order.
    found.sort((a, b) => {
      if (a.el === b.el) return 0;
      return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    // Drop nested duplicates (a parent always precedes its children in document order).
    const kept = [];
    for (const f of found) {
      const last = kept[kept.length - 1];
      if (last && (last.el === f.el || last.el.contains(f.el))) continue;
      kept.push(f);
    }
    const turns = [];
    for (const f of kept) {
      const t = textOf(f.el);
      if (t) turns.push(f.role + ": " + t);
    }
    return turns;
  }

  function fallbackText() {
  try {
    const root =
      document.querySelector("article") ||
      document.querySelector("main, [role='main']") ||
      document.body;
    const clone = root.cloneNode(true);
    clone
      .querySelectorAll(
        'nav, aside, header, footer, script, style, noscript, svg, [role="navigation"], [role="banner"], [role="complementary"]'
      )
      .forEach((n) => n.remove());
    return clean((clone.textContent || "").replace(/\s+/g, " "));
    } catch (e) {
      return "";
    }
  }

  let full = "";
  let source = "fallback";

  try {
    for (const strategy of strategiesFor(host)) {
      const turns = extract(strategy);
      if (turns.length) {
        full = turns.join("\n\n");
        source = "site-selectors";
        break;
      }
    }
  } catch (e) {
    full = "";
  }

  if (!full) {
    full = fallbackText();
    source = "fallback";
  }

  let truncated = false;
  if (full.length > MAX_CONTEXT) {
    full = full.slice(full.length - MAX_CONTEXT); // keep the most recent part
    truncated = true;
  }

  let selectedText = "";
  try {
    selectedText = (window.getSelection() ? window.getSelection().toString() : "").trim();
    if (selectedText.length > MAX_SELECTION) selectedText = selectedText.slice(0, MAX_SELECTION);
  } catch (e) {}

  return { fullContext: full, selectedText, source, truncated };
})();