---
name: growing-diagram-post
description: Start or continue a long groovecoder.com post written as a chat between Luke and Claude, beside one diagram that grows as the reader scrolls. Use when Luke picks something to write about (often from a read-feeds briefing), gives article links and a take, or asks for a diagram-heavy post.
---

`private-counsel/index.markdown` and `js/diagrams/layouts/private-inference.json` are the worked example. Read both before drafting. [FORMAT.md](FORMAT.md) has the template and diagram rules; read it before writing any markup.

Luke writes his own bubbles. Claude supplies the research, the Claude bubbles, the diagrams and the checks.

## Starting a post

1. **Topic.** Use the items Luke picked from the briefing in this session, or the links he gave. Done when you have the source links and Luke's take in his own words. Ask for whichever is missing; the briefing's post ideas are Claude's, not his take.
2. **Sources.** Open every source, and the original behind any coverage. Done when each claim the post needs has a link you have read, and the claims you couldn't confirm are listed for Luke.
3. **Diagram plan.** List the steps, one line each: what the reader learns and what gets added. Each step keeps everything before it and adds one or two things. A late step may change the picture completely if that is the point. Agree on the list with Luke before writing prose.
4. **Something to try.** Suggest one small test or prototype Luke could run, so the post has first-hand results. Skip it if he says no. Real output goes in the post as text, with a note on how it was recorded and what was cut.
5. **Draft.** Create `<slug>/index.markdown` and its layout file. Turn Luke's take into his bubbles using his words, and leave an empty Luke bubble wherever his opinion is needed, always including the closing. Done when every planned step has a bubble and a diagram.
6. **Check** (below), then give Luke the preview address and the list of bubbles waiting for him.

## Working on it together

- Luke edits the file between messages. Re-read it before every edit, change only the exact text involved, and tell him to reload his editor afterwards.
- When he rewrites a bubble, leave his wording alone. Check whether the Claude bubble under it still fits, and point out factual problems instead of fixing them silently.
- A new fact needs a source, a test result, or a plain "we didn't check this".
- Describe a prototype as a prototype, and only mention plans Luke has said he has.

## Checking

Run `sh scripts/preview.sh`, serve `_site`, and look at screenshots: 1280 wide in light and dark, and 390 wide. Scroll through every diagram step. Done when each step shows the right boxes, no label is cut off or sits on a line, nothing scrolls sideways, and the browser console is clean. If Luke still sees the old page, he needs Cmd+Option+R.

## Publishing

The repo is public and a push to `gh-pages` is live in about a minute, so even an unlisted draft is readable on GitHub once pushed. Commit and push only when Luke says so, each time, staging files by name.

1. **Unlisted**, for a few first readers. `unlisted: true` adds noindex and makes the discussion links point to Luke's profiles instead of sharing the address. Being a page and not in `_posts/` is what keeps it off the home page.
2. **Live check.** Wait until `gh api repos/groovecoder/groovecoder.com/pages/builds/latest` says `built` for your commit, then check the page itself and confirm the home page doesn't mention it.
3. **Full post**, when Luke asks. Recheck facts that may have changed, move the file to `_posts/YYYY-MM-DD-<slug>.markdown` with today's date, remove `unlisted`, and leave a redirect at the old address.
