# Papa-Smurf

## The Papa Philosophy

A place for Papa to tell his stories, in his own words, so they can be crafted into something lasting.

Status: started December 26, 2026. A working theory, built one story at a time.

## What this is

Papa has lived a life full of stories, and the lessons in them only count because he actually lived them. This project collects those stories through a simple intake, then turns each one into a finished Papa Philosophy post, with Papa's approval before anything is published.

Two principles run through all of it:

1. Memories are the best currency. Money comes and goes. A life actually lived, and the memories from it, good and bad, are what you keep.
2. You cannot give advice you have not lived. Real counsel comes from people who went through hard times and turned it around.

## How a story becomes a post

Papa opens the intake at `intake.html` from the "Tell a story, Papa" button on the home page. It is one page, made for a phone. No account, no login, nothing to install.

The intake has seven fields: the story, when and where it happened, who else was in it, what went wrong or what went right, what he learned from it, his philosophy for the day in one line, and a name for the story if he has one. Only the story is needed. The rest can be left blank. Papa can send part of a story now and more later, and spelling does not matter.

When Papa sends a story, it goes into a story packet (`docs/story-packet.md`): the raw story, then the details, then a crafted draft. The raw story is the record and is never edited. Crafting happens only in the draft. Papa approves the draft, and nothing publishes without his approval. Then the finished piece is posted here.

The intake sends a browser form POST (multipart/form-data) to the form endpoint set in `INTAKE_ENDPOINT` at the top of the script in `intake.html`. That endpoint is the Vercel function in `backend/api/intake.js`, deployed at `https://papa-smurf-intake.vercel.app/api/intake`. It accepts the POST from this site, returns a JSON reply the page can read, and saves the whole submission as one private JSON file in the Vercel Blob store `papa-smurf-stories`. Stories are not written to this repo and are not on the public site.

Brian reads submissions in the key-protected inbox at `https://papa-smurf-intake.vercel.app/api/inbox`, newest first. The key is stored as `INBOX_KEY` in the Vercel project `papa-smurf-intake`. The raw story stays as sent. Crafting happens only in the story packet draft, and nothing publishes without Papa's approval.

If the endpoint cannot be reached, the page keeps the story on screen and offers the email fallback to `brian@fullstacks.live` with the subject `Papa story intake`. If `INTAKE_ENDPOINT` is empty, the page goes straight to that email fallback.

## Site

Hosted on GitHub Pages from this repo, main branch, root folder.

The intake backend lives in `backend/` and runs on Vercel as the project `papa-smurf-intake`, with the private Blob store `papa-smurf-stories` connected to it. The Vercel project is not linked to this repo, so after changing files in `backend/`, deploy them to the project as a new production deployment.
