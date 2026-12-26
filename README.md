# Papa-Smurf

## The Papa Philosophy

A place for Papa to tell his stories, in his own words, so they can be crafted into something lasting.

Status: started December 26, 2026. A working theory, built one story at a time.

## What this is

Papa has lived a life full of stories, and the lessons in them only count because he actually lived them. This project collects those stories through a simple intake, then turns each one into a finished Papa Philosophy post, with Papa's approval before anything is published.

Two principles run through all of it:

1. Memories are the best currency. Money comes and goes. A life actually lived, and the memories from it, good and bad, are what you keep.
2. You cannot give advice you have not lived. Real counsel comes from people who went through hard times and turned it around.

## The intake

Papa tells a story through the intake page on the site. No account, no login, nothing to install. He can send a story in pieces, in his own words, exactly how he would tell it.

The raw story is the record and is never edited. Crafting happens in a separate draft, built from the raw story, and nothing publishes without Papa's approval.

## How a story becomes a post

1. Papa submits a story through the intake at `intake.html`
2. The story is put into a story packet (`docs/story-packet.md`): the raw story, then the details, then a crafted draft
3. Papa approves the draft
4. The finished piece is posted here

The intake sends a browser form POST (multipart/form-data) to the form endpoint set in `INTAKE_ENDPOINT` at the top of the script in `intake.html` (left empty for now). Use an endpoint that accepts a form POST from this site and lets the page read the response. While `INTAKE_ENDPOINT` is empty, the intake opens the visitor's email app with the story filled in for `brian@fullstacks.live` and the subject `Papa story intake`.

## Site

Hosted on GitHub Pages from this repo, main branch, root folder.
