import { createHash, timingSafeEqual } from "node:crypto";
import { del, get, list } from "@vercel/blob";

// Papa story inbox.
// Shows every story sent through the intake, newest first.
// Open it with the inbox key in the URL (?key=...) or the x-inbox-key header.

const STORY_PREFIX = "stories/";
const MAX_STORIES = 200;
const INTAKE_URL = "https://fullstackslife.github.io/Papa-Smurf/intake.html";

const HTML_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
};

const STYLE = [
  ":root { color-scheme: dark; }",
  "* { box-sizing: border-box; }",
  "body { margin: 0; background: #101418; color: #f2ede4; font-family: system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif; font-size: 1.05rem; line-height: 1.55; }",
  "main { max-width: 760px; margin: 0 auto; padding: 20px 16px 64px; }",
  "h1 { margin: 8px 0; font-family: Georgia, \"Times New Roman\", serif; font-size: clamp(1.8rem, 8vw, 2.4rem); line-height: 1.1; }",
  ".lead { margin: 0 0 20px; color: #c9bfa8; }",
  ".count { margin: 0 0 18px; color: #a9b7c3; font-size: 0.95rem; }",
  ".story { margin: 0 0 18px; padding: 16px 16px 18px; background: #171d23; border: 1px solid #2c3842; border-left: 4px solid #d9a441; border-radius: 0 12px 12px 0; }",
  ".story h2 { margin: 0 0 2px; font-family: Georgia, \"Times New Roman\", serif; font-size: 1.45rem; line-height: 1.2; overflow-wrap: anywhere; }",
  ".when { margin: 0 0 14px; color: #a9b7c3; font-size: 0.9rem; }",
  ".field { margin: 0 0 14px; }",
  ".field h3 { margin: 0 0 4px; color: #c9bfa8; font-size: 0.85rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; }",
  ".field pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-family: inherit; font-size: 1.05rem; color: #f2ede4; }",
  ".meta { margin: 14px 0 0; padding-top: 10px; border-top: 1px solid #2c3842; color: #a9b7c3; font-size: 0.85rem; overflow-wrap: anywhere; }",
  ".note, .empty { margin: 0 0 18px; padding: 14px 16px; background: #171d23; border-left: 4px solid #d9a441; border-radius: 0 10px 10px 0; color: #c9bfa8; }",
  "a { color: #d9a441; }",
  "form { display: grid; gap: 12px; max-width: 420px; }",
  "label { font-weight: 700; }",
  "input[type=\"password\"] { width: 100%; min-height: 52px; padding: 12px 14px; border: 2px solid #2c3842; border-radius: 10px; background: #1d252d; color: #f2ede4; font: inherit; }",
  "button { min-height: 52px; border: 0; border-radius: 10px; background: #d9a441; color: #101418; font: inherit; font-weight: 800; cursor: pointer; }",
  "button:focus-visible, input:focus-visible { outline: 3px solid #f2ede4; outline-offset: 2px; }"
].join("\n");

const STORY_FIELDS = [
  { name: "story", label: "The story" },
  { name: "when_where", label: "When and where did it happen?" },
  { name: "people", label: "Who else was in it?" },
  { name: "wrong_or_right", label: "What went wrong, or what went right?" },
  { name: "learned", label: "What did you learn from it?" },
  { name: "philosophy", label: "Your philosophy for the day" }
];

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTime(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short"
  });
}

function keyMatches(candidate, expected) {
  if (typeof candidate !== "string" || typeof expected !== "string") return false;
  if (!candidate || !expected) return false;
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

function isAuthorized(request) {
  const expected = process.env.INBOX_KEY || "";
  const header = request.headers.get("x-inbox-key");
  const url = new URL(request.url);
  const candidate = header || url.searchParams.get("key") || "";
  return keyMatches(candidate, expected);
}

function htmlResponse(title, body, status) {
  const doc =
    "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n" +
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n" +
    "<meta name=\"robots\" content=\"noindex, nofollow\">\n" +
    "<meta name=\"referrer\" content=\"no-referrer\">\n" +
    "<meta name=\"theme-color\" content=\"#101418\">\n" +
    "<title>" + escapeHtml(title) + "</title>\n" +
    "<style>\n" + STYLE + "\n</style>\n</head>\n<body>\n<main>\n" +
    body + "\n</main>\n</body>\n</html>\n";
  return new Response(doc, { status: status, headers: HTML_HEADERS });
}

function jsonResponse(body, status) {
  return Response.json(body, {
    status: status,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" }
  });
}

function keyPage(badKey) {
  const notice = badKey
    ? "<p class=\"note\" role=\"alert\">That key did not work. Try again.</p>\n"
    : "";
  return htmlResponse(
    "Papa story inbox",
    "<h1>Papa story inbox</h1>\n" +
      "<p class=\"lead\">Private. Nothing here is published.</p>\n" +
      notice +
      "<form method=\"get\" action=\"\">\n" +
      "<label for=\"key\">Inbox key</label>\n" +
      "<input id=\"key\" name=\"key\" type=\"password\" autocomplete=\"current-password\" required>\n" +
      "<button type=\"submit\">Open inbox</button>\n" +
      "</form>",
    401
  );
}

function renderStory(record, blob) {
  const hasName =
    typeof record.story_name === "string" && record.story_name.trim().length > 0;
  const title = hasName ? record.story_name.trim() : "Untitled story";
  const pathname = typeof blob.pathname === "string" ? blob.pathname : "";
  const parts = [
    pathname
      ? "<article class=\"story\" data-pathname=\"" + escapeHtml(pathname) + "\">"
      : "<article class=\"story\">"
  ];

  parts.push("<h2>" + escapeHtml(title) + "</h2>");

  const received = formatTime(record.received_at || blob.uploadedAt);
  if (received) {
    parts.push("<p class=\"when\">Received " + escapeHtml(received) + "</p>");
  }

  STORY_FIELDS.forEach(function (field) {
    const value = record[field.name];
    if (typeof value === "string" && value.trim().length > 0) {
      parts.push(
        "<div class=\"field\"><h3>" + escapeHtml(field.label) + "</h3><pre>" +
          escapeHtml(value) + "</pre></div>"
      );
    }
  });

  const meta = [];
  const sentFrom =
    typeof record.submitted_from === "string" ? record.submitted_from.trim() : "";
  if (sentFrom) meta.push("Sent from " + escapeHtml(sentFrom));
  const browserTime = formatTime(record.submitted_at);
  if (browserTime) meta.push("Browser time " + escapeHtml(browserTime));
  if (meta.length > 0) {
    parts.push("<p class=\"meta\">" + meta.join("<br>") + "</p>");
  }

  parts.push("</article>");
  return parts.join("\n");
}

async function listAllStories() {
  const blobs = [];
  let cursor;
  do {
    const page = cursor
      ? await list({ prefix: STORY_PREFIX, limit: 1000, cursor: cursor })
      : await list({ prefix: STORY_PREFIX, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.cursor;
  } while (cursor);
  return blobs;
}

async function loadStories() {
  const all = await listAllStories();
  const ordered = all.sort(function (a, b) {
    return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
  });
  const newest = ordered.slice(0, MAX_STORIES);
  const records = [];

  for (const blob of newest) {
    try {
      const file = await get(blob.url, { access: "private" });
      if (!file || file.statusCode !== 200) continue;
      const text = await new Response(file.stream).text();
      const record = JSON.parse(text);
      if (record && typeof record === "object") {
        records.push({ record: record, blob: blob });
      }
    } catch (problem) {
      console.error(
        "Papa story inbox: one story could not be read:",
        problem && problem.message ? problem.message : problem
      );
    }
  }

  return {
    records: records,
    total: ordered.length,
    capped: ordered.length > MAX_STORIES
  };
}

export async function GET(request) {
  if (!isAuthorized(request)) {
    const url = new URL(request.url);
    const tried = Boolean(
      url.searchParams.get("key") || request.headers.get("x-inbox-key")
    );
    return keyPage(tried);
  }

  let data;
  try {
    data = await loadStories();
  } catch (problem) {
    console.error(
      "Papa story inbox: could not list stories:",
      problem && problem.message ? problem.message : problem
    );
    return htmlResponse(
      "Papa story inbox",
      "<h1>Papa story inbox</h1>\n" +
        "<p class=\"lead\">Private. Nothing here is published.</p>\n" +
        "<p class=\"note\" role=\"alert\">The inbox could not be read just now. Try again in a moment.</p>",
      500
    );
  }

  const count = data.records.length;
  let countLine;
  if (count === 0) {
    countLine = "No stories yet.";
  } else if (count === 1) {
    countLine = "1 story, newest first.";
  } else {
    countLine = count + " stories, newest first.";
  }
  if (data.capped) {
    countLine += " Showing the newest " + MAX_STORIES + ".";
  }

  const parts = [
    "<h1>Papa story inbox</h1>",
    "<p class=\"lead\">Private. Nothing here is published.</p>",
    "<p class=\"count\">" + escapeHtml(countLine) + "</p>"
  ];

  if (count === 0) {
    if (data.total > 0) {
      parts.push(
        "<p class=\"note\" role=\"alert\">The stories in the store could not be read just now. Try again in a moment.</p>"
      );
    } else {
      parts.push(
        "<p class=\"empty\">No stories yet. A story sent through the <a href=\"" +
          INTAKE_URL + "\">intake page</a> shows up here.</p>"
      );
    }
  } else {
    data.records.forEach(function (item) {
      parts.push(renderStory(item.record, item.blob));
    });
  }

  return htmlResponse("Papa story inbox", parts.join("\n"), 200);
}

export async function DELETE(request) {
  if (!isAuthorized(request)) {
    return jsonResponse({ ok: false, error: "Not allowed." }, 401);
  }

  const url = new URL(request.url);
  const pathname = url.searchParams.get("pathname") || "";
  if (!/^stories\/[A-Za-z0-9._-]+\.json$/.test(pathname)) {
    return jsonResponse({ ok: false, error: "Unknown story." }, 400);
  }

  try {
    await del(pathname);
  } catch (problem) {
    console.error(
      "Papa story inbox: delete failed:",
      problem && problem.message ? problem.message : problem
    );
    return jsonResponse({ ok: false, error: "The story could not be deleted." }, 502);
  }

  return jsonResponse({ ok: true }, 200);
}
