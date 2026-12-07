# Figpress — you, as a collectible

Status: proof of concept (mock). Branch `phase-7/figpress`. Preview: `/figpress/`.
Mock: `docs/mock/figpress.html` · checks: `docs/mock/tests/figpress-check.mjs` · shots: `docs/mock/shots/figpress/`.

## The idea in one line
Build a brick-toy-style figure of yourself in about a minute, then take it everywhere: profile picture, a WhatsApp sticker pack, a phone wallpaper, a collectible card. Same figure every time. Nothing leaves your device.

## Why it should exist

**1. The demand is proven — twice in 2025.**
- ChatGPT image generation: 130M+ users made 700M+ images in its first week (OpenAI, Apr 2025). The "AI action figure / starter pack" trend rode that wave in April. [the-decoder](https://the-decoder.com/chatgpts-image-generation-explodes-with-700m-creations-in-first-week/), [Know Your Meme](https://amp.knowyourmeme.com/memes/ai-action-figures), [PetaPixel](https://petapixel.com/2025/04/09/chatgpt-can-turn-you-into-a-toy-action-figure/)
- Gemini "Nano Banana" figurine trend, Sept 2025; the model passed 500M images in under two weeks (all uses, not only figurines). [Google](https://blog.google/intl/en-in/company-news/india-goes-bananas-for-google-gemini/)
- People clearly want *themselves as a toy*. The trend keeps coming back.

**2. AI does the first image well and everything after it badly. That gap is our product.**
- AI can't hold a character steady: users report different faces, skin tones and proportions between images. [OpenAI forum](https://community.openai.com/t/need-for-character-consistency-and-style-locking-in-image-generation/1232362)
- A sticker pack needs the *same* figure in 12 expressions. A card, a wallpaper and a profile picture need the same figure again. AI gives you one-off pictures; Figpress gives you a character.
- You can't "change the shirt to green" on an AI image without re-rolling the whole thing. Here it's one tap.

**3. Privacy is now a selling point, not a footnote.**
- Stanford and consumer groups warned against uploading face photos for the trend (photo retention, model training, deepfakes). [Click2Houston](https://www.click2houston.com/news/local/2025/04/17/ai-turned-your-selfie-into-an-action-figure-should-you-be-worried-about-this-viral-trend/), [TechRadar](https://www.techradar.com/computing/cyber-security/everyone-wants-the-viral-ai-doll-but-its-a-privacy-nightmare-waiting-to-happen), [Kaspersky](https://me-en.kaspersky.com/about/press-releases/mind-cyber-security-and-privacy-when-creating-a-fun-image-of-yourself-warns-kaspersky)
- Figpress needs no photo at all. Photo assist is optional and runs on the device. It fits D52's rule 7: no accounts, no server.

**4. Nobody makes the thing we'd make.**
- Existing "minifig maker" sites are AI photo-to-picture wrappers (Brick'd, Kapwing, Pippit, Two Three Bricks…). None found offers an editable figure, a consistent expression set, or sticker-pack export.
- LEGO's own options are physical and paid: Minifigure Factory ~$11.99 a figure; the online factory beta closed in 2022; the LEGO Play avatar maker is kids-only and can't export. [Jay's Brick Blog](https://jaysbrickblog.com/news/the-online-lego-minifigure-factory-beta-will-end-on-9-september-2022/), [LEGO Play](https://apps.apple.com/us/app/lego-play/id6502331190)

**5. The outputs live where people already spend time.**
- WhatsApp says billions of stickers are sent daily. [WhatsApp](https://blog.whatsapp.com/staying-connected-through-stickers?lang=en)
- Snapchat's Bitmoji (a personal avatar sticker) is the closest proof that people send *themselves* as stickers — Snap reports 477M daily users (Q3 2025). [Snap](https://newsroom.snap.com/snapchat-recap-2025)
- Every export is shown to other people, so the tool markets itself.

**6. It's on-taste for D52.** It comes straight out of the Pinterest board: studio shots on seamless colour, one-colour blank figures, face sheets, one costume + one prop.

## What the POC proves (19/19 checks pass)

| Check | Result |
|---|---|
| Build a specific person | 10 taps |
| Share link restores the exact figure, no server | yes (≈380-char link) |
| Same figure renders identically every time | yes |
| Sticker pack meets WhatsApp spec | 12 × 512×512 WebP, transparent, max 25 KB (limit 100 KB), tray 96×96 PNG 9 KB |
| Pack build time | ~2 s for all 12, in the browser |
| Portrait | 1080×1080 PNG |
| Figure | classic minifig proportions: stud, cylinder head, C-hands, trapezoid torso, hip block |
| Mono wallpaper | 1170×2532 PNG (iPhone) |
| Series card | 1080×1350 PNG (Instagram portrait) |
| Photo assist (hair + top colour) | 4/4 on synthetic head-and-shoulders photos; tap-to-correct for real ones |
| Range | ~10.7 billion option combinations |
| Builder speed | ~4 ms per change |
| Phone (390px) | no sideways scroll, all tap targets ≥ 28px, no errors |

What it does **not** prove yet: that real people like the look, or that they'd share it. That's the next test (below).

## Risks and how we handle them

1. **LEGO trademark — the biggest risk.** EU courts upheld LEGO's 3D minifigure trademark in 2015 and again in Dec 2023; a look-alike app got a legal warning in 2025. [IPKat 2023](https://ipkitten.blogspot.com/2023/12/general-court-maintains-validity-of.html)
   - Decision (Chintan, Dec 2026): the figure keeps the classic minifig look (stud, C-hands, trapezoid torso). A softer original shape was tried first and rejected as "nothing like minifigs".
   - So: keep it a free, non-commercial fan tool for the community. No "LEGO" in the name, logo or domain; add "Unofficial fan project, not affiliated with the LEGO Group".
   - Before any public launch or paid feature: get an IP opinion. Fallback if challenged: switch to the softer original figure (already built, in git history).
2. **AI looks more impressive at first glance.** We don't compete on realism. We compete on a consistent, editable character and on art direction. The figure must look great — that's the real work.
3. **Stickers can't be installed from a browser.** WhatsApp only takes packs through an app. We export a `.wastickers` file (opens in common sticker-maker apps) plus the single PNG/WebP files; Telegram takes them through @Stickers. Write a 3-step guide; consider a tiny companion app later.
4. **Trends are spiky.** Ship the evergreen uses first (profile picture, stickers), not a trend format.

## Next test (cheap, real proof)
1. Share the preview with 15–20 people from the community. Ask them to make themselves and send one sticker into a group chat.
2. Measure: how many finish a figure, how many download anything, how many share without being asked.
3. Bar to build it properly: at least half finish a figure, and at least a third send or post an export.

## If it passes
Build as `apps/figpress` with the kit (GeneratorShell, useProject, saveFile). First release: builder, photo assist, portrait, sticker pack, mono wallpaper. Then: crew lineup, card series, print sheets.
