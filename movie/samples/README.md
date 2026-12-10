# Shaadi Movie sample files

The movie page only shows a sample when it is listed in `manifest.json`. Until then the card honestly says
"Sample film coming soon". Use real films you made with the Shaadi Movie pipeline, from couples who agreed
(or your own team), never stock footage passed off as ours.

| File | What it is | Size | Turn on in manifest.json |
|---|---|---|---|
| `hero.mp4` + `hero.webp` | 9:16 sample film on the first screen, muted loop | ≤1.5 MB, poster ≤40 KB | `"hero": true` |
| `{look}-general.mp4` + `.webp` | 5-8 s clip per look: `realistic`, `animated`, `watercolour`, `miniature` | 540x960 H.264, ≤1.2 MB, no audio; poster ≤40 KB | add `"realistic-general"` etc. to `"styles"` |
| `{look}-{tradition}.mp4` + `.webp` | Optional clip for a tradition: `hindu`, `muslim`, `sikh`, `christian`, `jain`, `mixed` | same | add `"realistic-sikh"` etc. to `"styles"` |
| `{look}-in-1.webp`, `{look}-in-2.webp` | The sample couple's 2 input photos for that look | ≤15 KB each | add the look to `"inputs"` |
| `tier-{sku}.mp4` + `.webp` | 5 s sample per length: `movie_30s`, `movie_1`, `movie_2`, `movie_3` | small, muted | add the sku to `"tiers"` |

Encode: `ffmpeg -i in.mp4 -t 7 -an -vf scale=540:960 -c:v libx264 -profile:v baseline -crf 28 -movflags +faststart out.mp4`
Poster: `ffmpeg -i out.mp4 -frames:v 1 -vf scale=540:960 -q:v 60 out.webp`
