# Format

The layouts add the About box at the top, the "What do you think?" bubble at the end, and the diagram script. Leave those out of the post.

## Template

````markdown
---
layout: post
diagram_layout: my-topic
unlisted: true
date: 2027-01-15
title: "Title"
tags:
- privacy
---

<div class="say luke" markdown="1">

The opening problem, with no diagram.

</div>

## First section

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

What this step adds.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary markdown="span">One sentence that is useful without opening it.</summary>

Details, with [links](https://example.com) to sources.

</details>
</div>

```mermaid
flowchart TB
  you["Your app<br/>asks a question"]
  you -->|encrypted| server["Server<br/>decrypts it"]
  classDef bad fill:#f6dcd6,stroke:#9b2c1a
  class server bad
```

</div>

{% include about-me.html %}

## What it means

<div class="say luke" markdown="1">

</div>
````

## Bubbles

- Luke's bubbles carry the whole argument. A reader who opens no Claude bubble should still follow the post.
- Claude's bubbles hold evidence, definitions, comparisons and caveats: one summary sentence, details inside. In them, Luke is "he", and Claude and Luke together are "we".
- Use an everyday comparison for a hard idea, like the phone booth for an enclave.
- Show technical output in `text` code blocks. Screenshots are jarring in dark mode.

## Diagrams

- Put each diagram in its own `.beside`, directly in the post and not inside another element. One diagram outside a `.beside` turns off the scrolling panel for the whole post.
- The first `.beside` starts below the About box, so put about 350px of opening bubbles before it to avoid a gap.
- The panel ends with the last `.beside`. Keep closing opinion sections out of `.beside`, and put `{% include about-me.html %}` above them to fill the sidebar.
- Each block is a complete picture: repeat every box, label and arrow that should still show.
- Keep a box's id the same in every step. Changing its label or color is how a step shows that something changed.
- Red (`classDef bad fill:#f6dcd6,stroke:#9b2c1a`) means exposed or at risk. Green (`classDef good fill:#e6eccf,stroke:#4a630f`) means protected. Use exactly these colors, because dark mode is matched to them.

With `diagram_layout`, `diagrams.js` reads only a small part of Mermaid: `id["label"]`, `a --> b`, `a -->|label| b` (one arrow per line), `subgraph id["label"]`, and `class a,b good`. Dashed arrows and other shapes are dropped without an error.

## Layout file

`js/diagrams/layouts/<name>.json` gives every box one fixed place for the whole post:

```json
{
  "size": [440, 200],
  "nodes": { "you": [0, 2, 240, 64], "server": [22, 130, 166, 64] },
  "edges": { "you>server": [[50, 66], [50, 130]] }
}
```

- `nodes` is `[left, top, width, height]`. Plan places for the final, fullest step first. Every id needs one, subgraphs included; a missing id makes the whole post fall back to ordinary Mermaid drawings and logs an error.
- Allow 18 of height per line of text, plus about 28. Text doesn't wrap, so break lines with `<br/>`.
- A subgraph's label sits at its top left, so start the boxes inside it about 30 lower.
- `edges` is optional. Straight arrows are worked out automatically; add a path only when one would cross a box or another label.
