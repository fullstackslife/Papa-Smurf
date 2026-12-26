import { put } from "@vercel/blob";

// Papa story intake endpoint.
// Accepts a browser form POST from the GitHub Pages intake page and saves
// each submission as one private JSON file in the Vercel Blob store.

const ALLOWED_ORIGIN = "https://fullstackslife.github.io";
const STORY_PREFIX = "stories/";
const STORY_FIELDS = [
  "story",
  "when_where",
  "people",
  "wrong_or_right",
  "learned",
  "philosophy",
  "story_name"
];
const MAX_STORY_LENGTH = 50000;
const MAX_TOTAL_LENGTH = 100000;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin"
};

function reply(body, status) {
  return Response.json(body, {
    status: status,
    headers: { ...CORS_HEADERS, "Cache-Control": "no-store" }
  });
}

function clip(value, maxLength) {
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

async function readSubmission(request) {
  const contentType = (request.headers.get("content-type") || "").toLowerCase();
  const values = {};

  if (
    contentType.includes("multipart/form-data") ||
    contentType.includes("application/x-www-form-urlencoded")
  ) {
    const form = await request.formData();
    for (const [name, value] of form.entries()) {
      if (typeof value === "string") {
        values[name] = value;
      }
    }
    return values;
  }

  if (contentType.includes("application/json")) {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      for (const [name, value] of Object.entries(body)) {
        if (typeof value === "string") {
          values[name] = value;
        }
      }
    }
    return values;
  }

  return null;
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return reply(
    {
      ok: true,
      service: "Papa story intake",
      method: "POST",
      fields: ["_subject", ...STORY_FIELDS, "submitted_from", "submitted_at"]
    },
    200
  );
}

export async function POST(request) {
  let values;
  try {
    values = await readSubmission(request);
  } catch (problem) {
    return reply({ ok: false, error: "The form could not be read." }, 400);
  }

  if (!values) {
    return reply(
      { ok: false, error: "Send the form as multipart/form-data or JSON." },
      415
    );
  }

  const story = typeof values.story === "string" ? values.story : "";
  if (!story.trim()) {
    return reply({ ok: false, error: "The story is empty." }, 400);
  }
  if (story.length > MAX_STORY_LENGTH) {
    return reply({ ok: false, error: "The story is too long." }, 413);
  }

  const totalLength = Object.values(values).reduce(function (sum, value) {
    return sum + (typeof value === "string" ? value.length : 0);
  }, 0);
  if (totalLength > MAX_TOTAL_LENGTH) {
    return reply({ ok: false, error: "The submission is too long." }, 413);
  }

  const receivedAt = new Date().toISOString();
  const id = receivedAt.replace(/[:.]/g, "-") + "-" + crypto.randomUUID().slice(0, 8);

  const record = {
    id: id,
    received_at: receivedAt,
    subject: clip(values._subject, 200)
  };
  STORY_FIELDS.forEach(function (name) {
    record[name] = typeof values[name] === "string" ? values[name] : "";
  });
  record.submitted_from = clip(values.submitted_from, 500);
  record.submitted_at = clip(values.submitted_at, 100);

  try {
    await put(STORY_PREFIX + id + ".json", JSON.stringify(record, null, 2), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false
    });
  } catch (problem) {
    console.error(
      "Papa story intake: save failed:",
      problem && problem.message ? problem.message : problem
    );
    return reply({ ok: false, error: "The story could not be saved. Try again." }, 500);
  }

  return reply({ ok: true, id: id }, 201);
}
