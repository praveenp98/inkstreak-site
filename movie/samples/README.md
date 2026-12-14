# Shaadi Movie sample files

The movie page only shows a sample when it is listed in `manifest.json`. Until then the card honestly says
"Sample film coming soon". Use real films you made with the Shaadi Movie pipeline, from couples who agreed
(or your own team), never stock footage passed off as ours.

| File | What it is | Size | Turn on in manifest.json |
|---|---|---|---|
| `hero.mp4` + `hero.webp` | 9:16 sample film on the first screen, muted loop | ≤1.5 MB, poster ≤40 KB | `"hero": true` |
| `{look}-general.mp4` + `.webp` | 5-8 s clip per look: `realistic`, `animated` | 540x960 H.264, ≤1.2 MB, no audio; poster ≤40 KB | add `"animated-general"` to `"styles"` |
| `{look}-{tradition}.mp4` + `.webp` | Optional clip for a tradition: `hindu`, `muslim`, `sikh`, `christian`, `jain`, `mixed` | same | add `"animated-sikh"` etc. to `"styles"` |
| `{look}-in-1.webp`, `{look}-in-2.webp` | The sample couple's 2 input photos for that look | ≤15 KB each | add the look to `"inputs"` |
| `full.mp4` | The whole sample film with sound, opened from "Sound on" on the first screen | 720x1280, ≤3.5 MB | `"full": true` |
| `anniv-hero.mp4` + `.webp`, `anniv-full.mp4`, `anniv-in-1/2.webp` | Anniversary page sample. A made-up couple (AI-generated people, not real), labelled so on the page | as hero / full | `"anniv": true`, `"annivFull": true` |
| `kavya-full.mp4` + `kavya.webp` | "More sample films" row under the first question: 1-minute film of a made-up couple (AI-generated people, not real), labelled so on the page. Loads only when tapped | 540x960, ≤3.5 MB; poster 360x640 ≤30 KB | add `"kavya"` to `"more"` (`"anniv"` there reuses the anniversary film) |
| `style-{vibe}.mp4` + `.webp` | 15 s sample per feel on the style step: `bollywood`, `royal`, `fairytale`, `comedy`, `travel`; ends on "Create yours" | 540x960, music kept (plays muted, tap for sound), ≤2.2 MB | add the vibe to `"vibes"` |
| `tier-{sku}.mp4` + `.webp` | 5 s sample per length: `movie_30s`, `movie_1`, `movie_2`, `movie_3` | small, muted | add the sku to `"tiers"` |

Encode: `ffmpeg -i in.mp4 -t 7 -an -vf scale=540:960 -c:v libx264 -profile:v baseline -crf 28 -movflags +faststart out.mp4`
Poster: `ffmpeg -i out.mp4 -frames:v 1 -vf scale=540:960 -q:v 60 out.webp`

## Poster extras samples (made-up AI couple from the 1-minute sample, not customers)

| File | What it is |
|---|---|
| `living-royal.mp4` + `.webp` | Real 5 s living poster (₹249 product), made by the same model and prompt as customer orders. 540 wide, no audio |
| `hdpack-royal.webp`, `hdpack-bollywood.webp`, `hdpack-fairytale.webp` | Real HD poster pack (₹99): the clean First Look plus the 2 extra styles |
| `firstlook-marked.webp` | The same First Look as the free version, with the shaadimovie.com watermark |
