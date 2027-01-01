---
layout: post
diagram_layout: private-inference
unlisted: true
date: 2026-12-31
title: "Private Counsel: Do you need Big AI to answer legal questions?"
tags:
- privacy
- security
- ai
---

{% include about-me.html %}

{% include chat-key.html %}

<div class="say luke" markdown="1">

A Legal Services Corporation study found low-income Americans [don't get enough help for 92% of their legal problems](https://justicegap.lsc.gov/resource/executive-summary/). Can AI help them?

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>Lynn White used AI to get her eviction notice overturned, and avoided about $73,000 in penalties and rent.</summary>

White was facing eviction in California. She appealed on her own, [with help from ChatGPT and Perplexity](https://www.nbcnews.com/tech/innovation/ai-chatgpt-court-law-legal-lawyer-self-represent-pro-se-attorney-rcna230401). AI helped her spot possible mistakes in the court's decisions, look up the law, and draft her own responses.

"I never, ever, ever, ever could have won this appeal without AI," she told NBC News.

</details>
</div>

<div class="say luke" markdown="1">

But, if you ask a "Big AI" model: "My landlord won't fix the heat. Can I stop paying rent if I'm already a month behind?", you tell Big AI that you're behind on rent, that your home is cold, and that you're in a fight with your landlord.

And the thing is, you may not need Big AI to answer all your legal questions. According to [Vals Access to Justice Benchmark](https://www.vals.ai/benchmarks/a2j), Qwen and DeepSeek are right up with Claude models.

|Model|Open?|Accuracy|Cost per test|
|-----|-----|--------|-------------|
|Qwen 3.8 Max|Yes|76%|$0.61|
|Claude Sonnet 5.5|No|75%|$2.37|
|DeepSeek V4.1 Flash|Yes|73%|$0.11|

Not only can an open model be cheaper, it lets you run fully end-to-end-encrypted private AI sessions. And that's what this post is about.

</div>

## What happens when you hit send

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

When you put a question into your AI app, the app encrypts the question before sending it. No-one on your WiFi, and not even your Internet Service Provider, can see what you're asking AI. That part is good. Still, the AI company's server decrypts the question and runs it thru a large language model on their GPU to answer it.

</div>

```mermaid
flowchart TB
  you["Your app<br/>'My landlord won't fix the heat.<br/>Can I stop paying rent?'"]
  you -->|encrypted| server["AI company's server<br/>decrypts the question"]
  server -->|readable| model["AI model on a GPU<br/>answers it"]
  classDef bad fill:#f6dcd6,stroke:#9b2c1a
  class server,model bad
```

</div>

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

Since the AI company decrypted the question, it has a plain text copy, which could be read by people. OpenAI even says not to enter information you wouldn't want reviewed, and that [authorized staff and service providers may access your content](https://help.openai.com/en/articles/7039943-data-usage-for-consumer-services-faq) to investigate abuse or handle legal matters. They may also use your content to improve their models, unless you opt out. And stored chats are also [vulnerable to hackers](https://techcrunch.com/2026/11/12/cyberattack-on-fireworks-ai-allowed-hackers-to-access-notion-customers-chat-transcripts/).

</div>

```mermaid
flowchart TB
  you["Your app<br/>'My landlord won't fix the heat.<br/>Can I stop paying rent?'"]
  you -->|encrypted| server["AI company's server<br/>decrypts the question"]
  server -->|readable| model["AI model on a GPU<br/>answers it"]
  server -->|readable| chats["Stored chats"]
  chats --> staff["Authorized staff and<br/>service providers"]
  chats --> thief["Hackers, if<br/>there's a breach"]
  classDef bad fill:#f6dcd6,stroke:#9b2c1a
  class server,model,chats,staff,thief bad
```

<div class="say luke" markdown="1">

A privacy policy is a promise about **who will** look. But a fully end-to-end-encrypted private AI session is built so no-one **can** look.

</div>

</div>

## Fully end-to-end-encrypted private AI sessions

<div class="say luke" markdown="1">

[Confer](https://confer.to) is a private AI service from Moxie Marlinspike, who founded Signal. Confer calls its approach [private inference](https://confer.to/blog/2026/01/private-inference/). (*Inference* just means running a model to get an answer.) It looks like solid design to me. [Tinfoil](https://tinfoil.sh), a company that rents out private inference to app developers, shares a lot of the same architecture. I'll use Confer to illustrate, and come back to Tinfoil later.

</div>

### Private inference takes three steps.

#### 1. Seal the entire computer that runs the AI

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

A private AI provider runs its model in a *trusted execution environment* (TEE), or **enclave**. An enclave sits inside a data center, but it [stops the data center from looking inside](https://confer.to/blog/2026/01/private-inference/).

This is just the first step. Because, if the AI provider's server still decrypts the question on its way into the enclave, they would still have a readable plain-text copy.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary markdown="span">Think of an enclave as a soundproof phone booth in an open office.</summary>

One company owns the building, pays the power bill, and can see you walk into the booth - but it can't hear what you say. A computer enclave is similar: the hardware sits inside the AI company's data center, but the company can't look inside.

The word "enclave" comes from "to lock in."

</details>
</div>

```mermaid
flowchart TB
  you["Your app<br/>'My landlord won't fix the heat.<br/>Can I stop paying rent?'"]
  you -->|encrypted| server["AI company's server<br/>decrypts the question"]
  server -->|readable| soft
  subgraph enclave["Enclave"]
    soft["Chat software"] --> model["AI model<br/>on a sealed GPU"]
  end
  classDef bad fill:#f6dcd6,stroke:#9b2c1a
  classDef good fill:#e6eccf,stroke:#4a630f
  class server bad
  class enclave good
```

</div>

#### 2. Decrypt inside the enclave

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

So, rather than encrypt your question to the AI provider's server, your app fetches a public key from the enclave, and sends your encrypted question [straight into the enclave](https://confer.to/blog/2026/01/private-inference/), and the answer comes back the same way. Confer builds that channel with [Noise](https://noiseprotocol.org/noise.html), a toolkit for designing encrypted connections. The server only passes encrypted messages along to the enclave, but it can't read them.

</div>

```mermaid
flowchart TB
  you["Your app<br/>'My landlord won't fix the heat.<br/>Can I stop paying rent?'"]
  you -->|encrypted| server["AI company's server<br/>passes it along,<br/>can't read it"]
  server -->|still encrypted| soft
  subgraph enclave["Enclave"]
    soft["Chat software<br/>decrypts the question"] --> model["AI model<br/>on a sealed GPU"]
  end
  enclave -->|public key| you
  classDef good fill:#e6eccf,stroke:#4a630f
  class enclave good
```

</div>

#### 3. Check the enclave before you send

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

Now your question goes encrypted straight into the enclave, but you still need to verify the software inside the enclave doesn't save a readable plain-text copy of your question somewhere else.

Confer publishes a fingerprint of every file of the software that's inside the enclave. Then the enclave creates and signs a fingerprint of the software inside the enclave.

So, before your app sends your question, it checks that the enclave's fingerprint matches the published fingerprint. If anything doesn't match, it doesn't connect.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary markdown="span">This is called *remote attestation*.</summary>

Confer makes one fingerprint that covers [every file on the system](https://confer.to/blog/2026/01/private-inference/) and publishes it to an append-only log. That means entries can be added, but not changed or removed.

The app checks two things: that the fingerprint matches, and that the encrypted channel really ends inside the enclave.

</details>
</div>

```mermaid
flowchart TB
  log["Public log:<br/>published fingerprint"] --> you
  chip["Enclave hardware:<br/>signed fingerprint<br/>and public key"] --> you
  you["Your app<br/>checks that they match,<br/>then sends the question"]
  you -->|encrypted| server["AI company's server<br/>passes it along,<br/>can't read it"]
  server -->|still encrypted| soft
  subgraph enclave["Enclave"]
    soft["Chat software<br/>decrypts the question"] --> model["AI model<br/>on a sealed GPU"]
  end
  code["Published software<br/>anyone can read"] --> log
  enclave --> chip
  classDef good fill:#e6eccf,stroke:#4a630f
  class log,chip,code,you,enclave good
```

<div class="say luke" markdown="1">

Private inference keeps an AI company from reading your question, because the question is only decrypted in a sealed place, by software your app has checked.

</div>

</div>

<div class="say luke" markdown="1">

But what if the software itself is sneaky? A matching fingerprint only proves the enclave is running the software they published. So the software has to be public too, so that anyone can check what it does with your question.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>Confer and Tinfoil publish their code, and Apple publishes its finished software for researchers to inspect.</summary>

* **Confer:** its [proxy](https://github.com/ConferLabs/confer-proxy) and [image](https://github.com/ConferLabs/confer-image) code is public. Confer says anyone can [build it and get the same fingerprint](https://confer.to/blog/2026/01/private-inference/).
* **Tinfoil:** it says all the code in its enclaves is [open source](https://docs.tinfoil.sh/verification/verification-in-tinfoil), and that its fingerprints come from public builds.
* **Apple:** it publishes [the finished software for researchers to inspect](https://security.apple.com/blog/private-cloud-compute/), but only some of the source code. That's checkable, but harder.

Even then, you're trusting that someone really looked, and that they didn't miss anything. We haven't reviewed or rebuilt any of this code ourselves.

</details>
</div>

## Which model goes in the enclave?

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

Confer uses [open-weight models](https://confer.to/blog/2026/03/encrypted-meta/). Open weight means the trained model is published, so you can download it and run it yourself. Anyone with [the right hardware](https://developer.nvidia.com/blog/confidential-computing-on-h100-gpus-for-secure-and-trustworthy-ai/#hardware_security_for_nvidia_h100_gpus) can put one in an enclave.

</div>

```mermaid
flowchart TB
  log["Public log:<br/>published fingerprint"] --> you
  chip["Enclave hardware:<br/>signed fingerprint<br/>and public key"] --> you
  you["Your app<br/>checks that they match,<br/>then sends the question"]
  you -->|encrypted| server["AI company's server<br/>passes it along,<br/>can't read it"]
  server -->|still encrypted| soft
  subgraph enclave["Enclave"]
    soft["Chat software<br/>decrypts the question"] --> model["Open-weight model<br/>on a sealed GPU"]
  end
  weights["Published model<br/>anyone can download"] --> model
  weights --> code["Published<br/>software + model"]
  code --> log
  enclave --> chip
  classDef good fill:#e6eccf,stroke:#4a630f
  class log,chip,code,you,enclave,weights good
```

<div class="say claude" markdown="1">
<details markdown="1">
<summary>Closed models can work this way too, but only if their owners set it up.</summary>

Apple does it with [Private Cloud Compute](https://security.apple.com/blog/expanding-pcc/). Meta does it with [Incognito Chat](https://about.fb.com/news/2026/05/incognito-chat-whatsapp/). OpenAI is [testing it with a few business customers](https://www.channelinsider.com/enterprise/news-openai-private-inference-alpha-msp/).

</details>
</div>

</div>

## I tried it myself

<div class="say luke" markdown="1">

I wanted to see more about how this works, so I built a small legal app for Oklahoma tenants. It runs DeepSeek V4.1 Flash in an enclave from [Tinfoil](https://tinfoil.sh). The app sends about a page of notes on Oklahoma landlord-tenant law along with every question.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>It’s like handing someone a cheat sheet before they answer.</summary>

I read the Oklahoma Legislature's copies of [Title 41](https://www.oklegislature.gov/OK_Statutes/CompleteTitles/os41.pdf) and [Title 12](https://www.oklegislature.gov/OK_Statutes/CompleteTitles/os12.pdf), and wrote 15 short notes on things like repairs, deposits and eviction deadlines. The app puts them in front of your question and encrypts it all together.

Without the notes, the model said the answer "depends on your state." With them, it listed Oklahoma's four options for a tenant with no heat.

The notes don't cover court cases or city rules, and no lawyer has checked them.

</details>
</div>

### What leaves your browser

<div class="say luke" markdown="1">

I asked it the question from the top of this post: "My landlord won't fix the heat. Can I stop paying rent if I'm already a month behind?" It said no, and listed what Oklahoma law lets a tenant do instead.

This is what the app sent from my browser:

```text
POST /v1/chat/completions HTTP/1.1
host: localhost:8799
content-length: 5799
authorization: Bearer local-prototype
x-tinfoil-enclave-url: https://router-0.tinfoil.sh
accept: application/json
content-type: application/json
ehbp-encapsulated-key: 3db336877af74203ecd94f11bd66acab… (2,240 characters)
user-agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/161.0.8219.4 Safari/537.36
origin: http://localhost:8799

0000  00 00 16 a3 21 97 d8 e0 0c 04 e1 0b 9c cb cc be  ....!...........
0010  81 98 72 b9 46 b9 2b cc 81 7b 0c 2c 47 d8 e3 b0  ..r.F.+..{.,G...
0020  ba 53 bb c0 97 cc 40 f0 11 30 91 13 3a 30 25 be  .S....@..0..:0%.
0030  1a 32 76 d0 22 1f d8 55 5f d2 a2 5d 5b a3 14 fa  .2v."..U_..][...
0040  55 20 db 82 08 6c e3 de 95 74 3a 5e d1 43 c0 52  U ...l...t:^.C.R
0050  aa b1 e1 9d 11 d9 77 7d af 1f db c3 23 4e 09 96  ......w}....#N..
0060  1a 21 c8 f2 f7 c5 2f 4e 48 50 2f e1 81 ad 16 07  .!..../NHP/.....
0070  a1 67 b6 f1 aa b5 89 8b 68 4e 6d e8 36 6a b0 0f  .g......hNm.6j..
… 5,671 more bytes
```

And this is the encrypted answer that came back:

```text
HTTP/1.1 200 OK
content-type: text/event-stream; charset=utf-8
date: Sun, 27 Dec 2026 21:36:00 GMT
ehbp-response-nonce: b69bab5d6fc46c4fb56419f4a14da65f156f3ed0586cdebaa32832ef256400f5
tinfoil-enclave: deepseek-v4-1-flash-inf15-0.tinfoil.containers.tinfoil.dev
tinfoil-pt: https://tinfoil.sh/predicate/sev-snp-guest/v2, https://tinfoil.sh/predicate/attestation/v3
transfer-encoding: chunked
vary: Origin

0000  00 00 02 1b e1 79 6b 06 8b 1d 3a a9 d3 ea 88 1e  .....yk...:.....
0010  b3 9a 78 00 ee ca 04 22 aa ab 58 85 50 73 24 5c  ..x...."..X.Ps$\
0020  5a 1a f4 05 21 5e e8 60 ae 4e 25 59 20 33 25 a1  Z...!^.`.N%Y 3%.
0030  b3 8b 0d 7e 40 db f4 50 bd de 18 1c cd 0a 11 c4  ...~@..P........
0040  b6 79 9e 02 05 07 53 b2 df 11 9b eb fe 42 c7 a5  .y....S......B..
0050  dc 32 4d 3a cc 12 5a f8 b8 0f 5b 25 57 fb 1f 85  .2M:..Z...[%W...
0060  2c ef 84 fe f7 10 08 eb af 47 d2 36 ca a8 ed ac  ,........G.6....
0070  f0 99 2f c2 f5 cf b0 e8 b9 ff d5 02 dd 4e 5d 77  ../..........N]w
… 77,712 more bytes
```

*From an automated test run on my laptop, recorded between the browser and Tinfoil. I left out some routine browser headers, and shortened the long key and both bodies. The request body is 5,799 bytes, including the app's instructions to the model.*

So anyone in between can tell *that* you asked something, but not *what*.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>Even Luke’s own server, which sits between the browser and Tinfoil, only got an encrypted question and answer.</summary>

The server is there to add Luke's Tinfoil account key, which has to stay secret, so every message passes through it.

We searched the question and the answer, as the server got them, for eight words like "landlord," "rent" and "heat," and found none. The same search on an unencrypted copy found all eight, so the search itself worked.

Luke's server could still see an IP address, the browser type, the time, the size of each message, and which model answered.

The headers aren't encrypted, but they don't give the question away either:

* **`ehbp-encapsulated-key`** lets the enclave work out the key that unlocks the question. The browser makes a new one for each question, using the enclave's public key. Only the enclave has the private key needed to use it. (EHBP is Tinfoil's [Encrypted HTTP Body Protocol](https://docs.tinfoil.sh/resources/ehbp).)
* **`ehbp-response-nonce`** is a random number the enclave picks for each answer. Both sides mix it with the secret from the question to make a new key, just for that answer. If anyone changes the answer on its way back, or swaps in the answer to a different question, that key won't unlock it.
* **`x-tinfoil-enclave-url`** tells Luke's server which enclave to pass the question to.
* **`tinfoil-enclave`** names the enclave that ran the model. That's how the server can tell which model answered.
* **`tinfoil-pt`** isn't explained in the Tinfoil docs we read. It seems to list the formats of the enclave's signed proof.

</details>
</div>

### What happened when the fingerprint was wrong

<div class="say luke" markdown="1">

We wrote a small script that uses the same Tinfoil code as the app, and changed one character of the fingerprint it expects. It refused to connect, and sent nothing.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>The app also refused when we tampered with the enclave’s proof, but there are two catches.</summary>

With the right fingerprint, the script let the request through. Then we tampered with the enclave's signed proof on its way to the app. The app said, "Enclave check failed. Your question was not sent." Luke's server never got a question.

The catches:

* Tinfoil uses two enclaves, not one. Your browser checks the first, and [Tinfoil says](https://docs.tinfoil.sh/verification/verification-in-tinfoil#chaining-enclaves) the first checks the one running the model. We didn't test that second check.
* Luke's server also sends you the web page that does the checking. A dishonest operator could send you a page that skips it.

</details>
</div>

### Were the answers any good?

<div class="say luke" markdown="1">

I made it a blind test. Claude wrote made-up tenant questions, and each model got the same notes on Oklahoma law. I picked the answer I'd want a tenant to get, without knowing which model wrote it.

This is how 10 questions turned out, with every answer about the same length:

|Model|Private?|Times I picked it best|Cost per question|
|-----|--------|----------------------|-----------------|
|Claude Opus 5.6|No|6 of 10|$0.0214|
|DeepSeek V4.1 Flash|Yes|3 of 10|$0.0019|
|GPT-6 Luna|No|1 of 10|$0.0007|
|Claude Haiku 5.5|No|0 of 10|$0.0009|

So Big AI did win, but most of the answers were very close to each other, and with only 10 questions, 6 to 3 could be luck.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>The private model cost about a tenth as much as Opus, but two to three times as much as the small closed models.</summary>

This was the second round. In the first, GPT-6 Luna won all 10 questions, but Luke was mostly picking it because its answers were shorter. So we wrote 10 new questions and matched the lengths. Luna then won 1 of 10.

It was also a small test, with one judge who isn't a lawyer. Luke was picking the answers he liked best, not checking the law, so these rounds could have mistakes nobody caught.

</details>
</div>

### Why not just run it on my laptop?

<div class="beside" markdown="1">

<div class="say luke" markdown="1">

That's even more private: the question never leaves your computer. So I did one more blind round, with DeepSeek in the enclave against Qwen3.5 9B on my MacBook.

I picked DeepSeek 10 out of 10 times. This was also the first round where I noticed answers that were *wrong*.

On my laptop, the choice was between more private and more accurate. The enclave let me use a better model and still keep the question private.

</div>

```mermaid
flowchart TB
  subgraph laptop["Your laptop: your question never leaves"]
    app["Your app<br/>'My landlord won't fix the heat.<br/>Can I stop paying rent?'"] --> local["Your own model"]
  end
  classDef good fill:#e6eccf,stroke:#4a630f
  class laptop good
```

<div class="say claude" markdown="1">
<details markdown="1">
<summary>One of the laptop model’s wrong answers could have cost a tenant their $700 deposit.</summary>

The tenant had moved out five months ago, and asked if it was too late to get the deposit back. Qwen said they'd likely lost it. But Oklahoma gives tenants six months to ask, and that was in the notes we gave it. It also gave out a wrong phone number for legal aid in Arkansas.

We only tried one small local model, with its reasoning turned off to get it to finish. It's much smaller than the Qwen in the table at the top of this post. A bigger one might do fine.

</details>
</div>

</div>

{% include about-me.html %}

## AI:NAL

<div class="say luke" markdown="1">

AI is not a lawyer. But I think people can use AI to understand their situation, then call their local legal aid office. Before trying this, I didn't even know that [Legal Services Corporation](https://www.lsc.gov) existed. It's a publicly-funded 501c3 established by the US Congress that funds organizations that provide civil legal aid to people who otherwise can't afford it.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>LSC funds 129 legal aid organizations, covering every state, and two of them are in Oklahoma.</summary>

Congress [set up LSC in 1974](https://www.lsc.gov/about-lsc/who-we-are). The groups it funds help people with low incomes, generally up to 125% of the federal poverty guidelines. In 2025, that was about $19,600 a year for one person, or $40,200 for a family of four.

LSC's [two Oklahoma groups](https://www.lsc.gov/grants/our-grantees) are:

* **[Legal Aid Services of Oklahoma](https://legalaidok.org/)** helps with evictions, landlord problems, family law and more. You can [apply online](https://legalaidok.org/apply) or call 1-888-534-5243. This is where Luke's prototype sends people. It also runs [Tulsa Right to Counsel](https://legalaidok.org/programs/tulsa-rtc-program/), for tenants facing eviction in some Tulsa ZIP codes.
* **[Oklahoma Indian Legal Services](https://www.oilsonline.org/)** helps members of federally recognized tribes with things like wills, expungements and Indian child welfare cases.

Somewhere else? LSC can help you [find your local office](https://www.lsc.gov/about-lsc/what-legal-aid/get-legal-help).

It's worth calling. Vals set 80% as the bar for a reliable first place to turn, and [no model reached it](https://www.vals.ai/benchmarks/a2j). The models were good at explaining the law in general, but much worse at naming specific local help. And Lynn White's win doesn't mean everyone will win: a [study of federal lawsuits](https://arxiv.org/abs/2605.29493) found no sign that AI has helped people without lawyers win more often.

</details>
</div>

<div class="say luke" markdown="1">

One more catch: "private" doesn't mean "privileged." Talking to an AI isn't the same as talking to your lawyer. Private AI keeps your chats from the AI company, but if you've saved them, a court can still order you to hand them over.

</div>

## The privacy paradox, again

<div class="say luke" markdown="1">

If this works, why isn't everyone using it? Sadly, I think it's the privacy paradox again. People say they want privacy, but they pick an AI provider for convenience. I don't blame them. People have other concerns - they don't have time to learn complicated privacy tech & products. And Big Tech is putting free convenient AI right in people's faces, feeds, and search results. So we need technologists to put free and convenient privacy tech into the everyday products people are already using.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>Surveys back this up: most people worry about AI privacy, but most don’t know if their assistant trains on their chats.</summary>

* **People worry, but few act.** In a [June 2026 survey](https://arxiv.org/html/2607.15134v1) of 1,999 US adults who use AI assistants, more than 80% were concerned about how their conversations are used. Only 18% had ever paid for a plan with better privacy.
* **It's hard to keep up.** About 60% didn't know whether their assistant trains on their chats. The people who did know used more privacy tools. The author's conclusion is that what holds people back is knowledge, not a lack of concern.
* **Convenience beats privacy.** [Proton asked](https://proton.me/blog/ai-chatbot-survey) 4,014 chatbot users in four countries why they'd take a sensitive topic to an AI instead of a person. Convenience and not being judged were the top reasons. Privacy ranked lower. (Proton sells a private AI assistant, so it has a stake in this.)
* **The AI comes to them.** Google says the AI Mode in its search engine has passed [1 billion monthly users](https://blog.google/company-news/inside-google/message-ceo/alphabet-earnings-q2-2026/).

</details>
</div>

## Don't make people choose

<div class="say luke" markdown="1">

We've seen it work before. In 2016, WhatsApp finished [turning on Signal's encryption for everyone](https://signal.org/blog/whatsapp-complete/), over a billion people. People didn't have to compare protocols or switch apps. It was just on.

Private AI could go the same way, and legal help would be a good place to start.

</div>

<div class="say claude" markdown="1">
<details markdown="1">
<summary>WhatsApp is adding private AI too, but this time people still have to choose it.</summary>

Meta's [Incognito Chat](https://about.fb.com/news/2026/05/incognito-chat-whatsapp/) is a separate mode that you start yourself. Meta said in May that it would roll out over the coming months.

It may not stay that way. Moxie Marlinspike, whose team brought Signal's encryption to WhatsApp, is now [working to build Confer's privacy technology into Meta AI](https://confer.to/blog/2026/03/encrypted-meta/). He says the plan is to "do the same thing again, for AI chat."

For legal help, the pieces exist, but they're separate. Legal aid groups [already run chatbots](https://law.duke.edu/news/making-ai-legal-self-help-tools-more-useful), but I couldn't find one that runs on private AI.

</details>
</div>

<div class="say luke" markdown="1">

I enjoyed digging into this topic and this tech. Maybe I'll get a chance to help someone apply it for real.

I also enjoyed trying out this new format and writing style for my blog posts. I really like to build myself demos to learn new tech topics. AI makes that super fast, so [understanding (the demo) is the new bottleneck](https://www.geoffreylitt.com/2026/07/02/understanding-is-the-new-bottleneck.html). I found the dialog and diagrams with AI helped me to understand this better. Maybe I'll do another post all about that.

</div>
