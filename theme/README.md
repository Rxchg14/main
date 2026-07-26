# RepRight — product page

Product detail page for the RepRight Shopify store, built from the 20kg bumper
plate mockup.

These files are **not yet pushed to Shopify**. They target the unpublished theme
`repright-theme-pdp` (preview `/t/10`), duplicated from the live
`repright-theme-v1-1-0`. Theme writes to the published theme are blocked, so the
copy is where this gets previewed before anyone publishes it.

## Files

| File | Change |
| --- | --- |
| `assets/pdp.css` | New. Light PDP treatment (`#EDEBE7` page, `#F5F4F1` assurance strip). The rest of the store is dark, so everything is scoped under `.pdp-light` and nothing else is affected. |
| `sections/main-product.liquid` | Breadcrumb, 44/56 gallery-to-buy-box split, configurable "Add to bag" label, a Warranty accordion, a per-pair price note, and a three-up assurance strip driven by `assure` blocks. |
| `snippets/icon.liquid` | Adds `truck`, `shield-check`, `refresh` and `play` to the existing icon set. |
| `templates/product.json` | Section settings and blocks carrying the mockup's copy — specs, assurances, delivery, warranty and the two FAQs. |
| `assets/theme.js` | Two fixes, described below. |

## theme.js fixes

Both were pre-existing and both break the mockup's buy box:

1. The variant picker hardcoded `'Add to cart'` / `'Sold out'`, so it overwrote
   the section's label on load. Labels now come from `data-add-text` /
   `data-sold-text` on the submit button and stay editable in the theme editor.
2. Add-to-cart stashed `btn.textContent` and restored it with `textContent`,
   which flattened the button's child spans — after one add, the label and the
   running line total were gone. It now saves and restores `innerHTML`.

The money-multiply helper used by the line total was factored out as `times()`
and is shared with the new per-pair note, so both respect the shop's currency
format and decimal separator.

## Per-pair note

The mockup shows a fixed "€70,00 per pair" beside the price. Hardcoding that
would be wrong at every weight other than 20kg, so the note is computed from the
selected variant: the `pair_template` setting takes `[price]` and the theme
substitutes twice the variant price, updating on variant change. Square
brackets, not Liquid braces — Liquid's lexer rejects `{{` inside a string
literal, so `replace: '{{price}}'` is a syntax error. A
`custom.pair_note` metafield on a product overrides it when a fixed string is
wanted.
