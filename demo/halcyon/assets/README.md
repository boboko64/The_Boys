# Halcyon brand assets

Drawn as SVG in Node.js (text converted to outlines, so no fonts are needed to render). PNGs are rasterised from those SVGs with @resvg/resvg-js. No AI image generation.

Palette, used exclusively: Porcelain #F3F0E8, Carbon #1A1A18, Signal yellow #F0C21A. No gradients, no opacity.

Fonts:
- IBM Plex Sans Condensed SemiBold: wordmark HALCYON, flavour names, OG headline. Medium: OG headline.
- DM Sans Regular and Medium: label descriptors, notes, footer, OG subline, contact sheet captions.

## Logo concept
A sun on a perfectly level horizon: a disc crossed by a straight horizontal bar that runs past the disc on both sides, next to the HALCYON wordmark in condensed caps. Calm, ruled, approved. In the required logo.svg and mark.svg the artwork is Carbon and the horizon is knocked out (transparent), so it shows whatever is behind it. The colour versions use a Signal yellow sun (Porcelain sun on yellow grounds) with a Carbon or Porcelain bar.

## Required files (Website Builder spec)

| File | Size | Use |
| --- | --- | --- |
| logo.svg | viewBox -6 -99.01 616.57 127.02 (616.57 x 127.02) | Horizontal lockup, mark + wordmark, Carbon #1A1A18, transparent |
| logo.png | 640 x 132 | logo.svg at 2x |
| logo-reversed.svg | same viewBox | Same artwork in Porcelain #F3F0E8, for Carbon backgrounds |
| logo-reversed.png | 640 x 132 | logo-reversed.svg at 2x |
| mark.svg | 64 x 64, square viewBox -6 -6 112 112 | Mark only, Carbon, transparent |
| mark-reversed.svg | 64 x 64, square | Mark only, Porcelain, transparent |
| favicon.svg | 64 x 64 | Colour mark on a Porcelain rounded square |
| favicon-32.png | 32 x 32 | Favicon |
| favicon-16.png | 16 x 16 | Favicon |
| apple-touch-icon.png | 180 x 180 | Apple touch icon, full-bleed Porcelain square |
| label-clear-skies.svg / .png | 1759 x 2127 | Flat label, Clear Skies (sparkling citrus), Porcelain ground |
| label-low-static.svg / .png | 1759 x 2127 | Flat label, Low Static (sparkling cucumber and mint), Carbon ground |
| label-pleasant-forecast.svg / .png | 1759 x 2127 | Flat label, Pleasant Forecast (sparkling stone fruit), Signal yellow ground |
| pattern.svg | 200 x 200 tile | Seamless tile, Porcelain and Carbon only |
| pattern.png | 1600 x 1600 | Pattern repeated 8 x 8 tiles |
| og.png | 1200 x 630 | Social preview: Porcelain ground, colour logo, "Halcyon. Sparkling calm, issued daily." |

## Extra files

| File | Size | Use |
| --- | --- | --- |
| logo-colour.svg / .png | 640 x 132 PNG | Lockup with Signal yellow sun, Carbon type, for Porcelain backgrounds |
| logo-colour-reversed.svg / .png | 640 x 132 PNG | Yellow sun, Porcelain bar and wordmark, for Carbon backgrounds |
| logo-colour-on-yellow.svg / .png | 640 x 132 PNG | Porcelain sun, Carbon bar and wordmark, for Signal yellow backgrounds |
| logo-wordmark.svg | viewBox 427 x 84.2 | Wordmark only, Carbon |
| logo-wordmark-reversed.svg | viewBox 427 x 84.2 | Wordmark only, Porcelain |
| mark-colour.svg / .png | 64 x 64 SVG, 512 x 512 PNG | Mark with Signal yellow sun |
| mark-mono.svg / .png | 64 x 64 SVG, 512 x 512 PNG | Outlined Carbon sun with solid horizon bar |
| mark-mono-reversed.svg / .png | 64 x 64 SVG, 512 x 512 PNG | Outlined Porcelain sun with solid horizon bar |
| mark.png, mark-reversed.png | 512 x 512 | PNG exports of the marks |
| apple-touch-icon.svg | 180 x 180 | Source for the apple touch icon |
| pattern-tile-2x.svg / .png | 400 x 400 | Single tile at 2x |
| og.svg | 1200 x 630 | Source for og.png |
| contact-sheet.png | 2400 x 2120 | Review sheet of all assets |

## Can labels
The replaceable smart object "Change This" in the ls.graphics Can Mockup.psd is 1759 x 2127 px, so each flat label is exactly 1759 x 2127, full bleed and opaque. The PSD and zip are not copied here.
Placement: the front of the can shows roughly the left and centre of the artboard. All content sits between x 120 and x 1120, and between y 150 and y 1600, leaving the right side (which wraps away and is partly hidden by fingers) and the lower area (covered by the lower hand) empty.
Flavours are told apart by ground colour, motif and layout, using only the three palette colours:
- Clear Skies: Porcelain ground, citrus-slice motif at the top right of the safe area, name below.
- Low Static: Carbon ground, cucumber-and-mint motif beside LOW, name in the middle.
- Pleasant Forecast: Signal yellow ground, stone-fruit motif below the description.
Each label carries a small colour logo, a flavour number (01 / 03 etc.), the descriptor, a short dry note, "Sparkling calm, issued daily." and "330 ml".

## Pattern
Level Carbon horizon bars alternating with small ringed bubbles (sparkle), staggered row to row. Checked for seams: the tile repeats exactly.

## Build
    cd demo/halcyon/assets/src
    node build.js      # all assets
    node contact.js    # contact sheet
Sizes and filenames are parameters in CFG at the top of build.js. Install `fontkit` and `@resvg/resvg-js` in this folder before running the scripts. The original `src/node_modules` symlink pointed at another machine path and is not in this repository.
