# Papa-Smurf

## The Papa Philosophy

A place for Papa to tell his stories, in his own words, so they can be crafted into something lasting.

Status: started December 26, 2026. A working theory, built one story at a time.

## What this is

Papa has lived a life full of stories, and the lessons in them only count because he actually lived them. This project collects those stories through a simple intake, then turns each one into a finished Papa Philosophy post, with Papa's approval before anything is published.

Two principles run through all of it:

1. Memories are the best currency. Money comes and goes. A life actually lived, and the memories from it, good and bad, are what you keep.
2. You cannot give advice you have not lived. Real counsel comes from people who went through hard times and turned it around.

## How the intake works

Papa opens the intake at `intake.html` from the "Tell a story, Papa" button on the home page. It is one page, made for a phone. No account, no login, nothing to install.

The intake has seven fields: the story, when and where it happened, who else was in it, what went wrong or what went right, what he learned from it, his philosophy for the day in one line, and a name for the story if he has one. Only the story is needed. The rest can be left blank. Papa can send part of a story now and more later, and spelling does not matter.

When Papa sends a story, it goes into a story packet (`docs/story-packet.md`): the raw story, then the details, then a crafted draft. The raw story is the record and is never edited. Crafting happens only in the draft. Papa approves the draft, and nothing publishes without his approval. Then the finished piece is posted here.

The intake sends a browser form POST (multipart/form-data) to the form endpoint set in `INTAKE_ENDPOINT` at the top of the script in `intake.html` (left empty for now). Use an endpoint that accepts a form POST from this site and lets the page read the response. While `INTAKE_ENDPOINT` is empty, the intake opens the visitor's email app with the story filled in for `brian@fullstacks.live` and the subject `Papa story intake`.

## Site

Hosted on GitHub Pages from this repo, main branch, root folder.
