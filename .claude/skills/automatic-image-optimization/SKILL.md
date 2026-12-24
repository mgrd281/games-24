---
name: automatic-image-optimization
description: Prepare product photos and covers for upload, or check image markup in this theme. Use for converting, resizing or compressing image files, removing photo metadata, slow or blurry images, srcset and sizes questions, and image alt texts.
---

# Automatic Image Optimization

## Purpose

Deliver sharp covers with little data. Shopify's image service already creates WebP or AVIF in every size the theme asks for, so the work is a clean source file and correct markup, not a build step.

## Activation Conditions

- Image files are supplied for products, collections or the theme.
- A page loads images slowly, shifts while loading, or shows blurry covers.
- Not for changing what a picture shows. Covers and publisher logos stay as supplied.

## Required Context

- `DESIGN.md`, "Produktbilder und Artikelbeschreibung".
- Where the image appears and how wide it is there at 390 px and 1440 px.
- Whether the shop may use the image. Publisher artwork needs permission.

## Workflow

1. Look at every image before processing it.
2. Run `npm run images -- <folder>`. Results go to `reports/images`, originals stay untouched.
3. Compare original and result at 100 %, especially small text, USK badges and gradients.
4. Upload the result only after the user agreed. Write an alt text with title, platform and content, such as "Legendenliga 27, Vorderseite der PS5-Box".
5. For markup problems, check `image_url` width, `sizes` and `loading` in the Liquid file.

## Best Practices

- Square or portrait covers with 2000 to 2400 px on the long side cover zoom and high-density screens. Shopify recommends 2048 × 2048 px for square images and accepts files [below 20 MB](https://help.shopify.com/en/manual/products/product-media/product-media-types).
- Load only the main image of a page eagerly with `fetchpriority="high"`. Everything below the first screen loads lazily.
- `sizes` describes the real display width. A wrong value costs more than a slightly larger file.
- Width and height stay in the markup so nothing jumps while loading.

## Common Mistakes

- Compressing an already compressed JPEG again. The script skips images that would not become at least 5 % smaller.
- Enlarging small covers. It adds data, not detail.
- Putting product images into `assets/`. Shopify only resizes files from its media library.
- Removing the AI label from generated images. Google requires the IPTC `DigitalSourceType` entry, so the script refuses such files.
- Leaving location data in photos taken with a phone. The script removes it.

## Validation Rules

- Originals are never overwritten or deleted.
- An existing result is never overwritten. Choose a new output folder for a second attempt.
- Transparency is kept.
- A result that looks worse than the original is discarded, regardless of its size.

## Quality Checklist

- [ ] Text and badges on the cover are readable
- [ ] Orientation and proportions are unchanged
- [ ] File size before and after is reported
- [ ] Alt text is specific, or empty for decoration
- [ ] No layout shift when the image loads

## Acceptance Criteria

Every supplied file is reported as written, skipped or failed, the originals are unchanged, and the user has seen a comparison before anything is uploaded.

## Output Format

A table with file, original size, new size, dimensions and status, followed by the path of the output folder.

## Examples

```sh
npm run images -- ~/Downloads/cover --max 2400 --quality 82
```

`geschrieben: cover/legendenliga-27-ps5.png 5120 KB → 410 KB, 1920×2400` (illustrative output)

## Failure Handling

- "Ziel existiert bereits": use `--out` with a new folder.
- An unreadable or unsupported file is reported and the rest continues. The exit code is 1.
- Visible bands or blurred text: raise `--quality` to 90 or upload the original.

## Verification Methods

- `node --test tests/unit/images.test.mjs`
- `npm run perf` before and after a markup change
- Network panel at 390 px: requested width close to display width times pixel density
