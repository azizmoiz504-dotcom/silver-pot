# Silver Pot: "Liquid Silver" website prototype

A redesigned website prototype for **Silver Pot**, the brand of Al Mohamadi Light Industries Co. LLC (Ajman, U.A.E., est. 1997), built from a full audit of the current site, [silverpot.org](https://silverpot.org).

It is static HTML, CSS and JS with no build step, so it can be hosted on GitHub Pages as it is.

| Page | What it covers |
| --- | --- |
| `index.html` | The brand story: preloader, live foil hero, manifesto and stats, 3D "Anatomy of a container", horizontal collection, sectors served, full range, company story and timeline, service promises, recycling, CTA, contact form and map, footer |
| `products.html` | The full catalogue: filters, search, quick view with zoom, deep links (`products.html#83166`, `products.html#foil`), enquiry cart |

## Creative direction

**Concept: "Liquid Silver".** Silver Pot sells aluminium, a material defined by how it catches light. The site treats every product as a jewel of the kitchen: deep-navy studio darkness, chrome highlights, and the brand's own three stars as accents.

- **Palette** comes from the existing logo: Royal `#2E3192`, Star Yellow `#FFE600`, Signal Red `#ED1C24`, plus Ink `#06081C`, Paper `#ECEEF3` and a chrome gradient.
- **Type**: Inter Tight (display/UI), Instrument Serif italic (emotional accents), JetBrains Mono (product codes and specs, since codes like *8342* are the product's identity).
- **Motion**:
  - The page background morphs between ink, paper and royal as you move through chapters.
  - Text lines rise out of masks, and manifesto words light up as you scroll.
  - The marquee speeds up and skews with scroll velocity.
  - The cursor and buttons react magnetically.

### Signature moments

1. **Real-time crumpled foil (WebGL fragment shader).** The hero is a live sheet of aluminium foil. Moving the cursor presses ripples into it, and scrolling "irons" the creases flat (`assets/js/foil.js`).
2. **Anatomy of a container (three.js).** A procedurally modelled tray with flared walls, pleated corners, a rolled rim and a Silver Pot-branded lid. It turns as you scroll while the lid lifts away, walking through five annotated details (`assets/js/anatomy.js`).
3. **Horizontal collection.** Containers, Platters and Foil glide past as pinned horizontal panels. Real product cut-outs drift in parallax, and every model code is a deep link into the catalogue.
4. **Stars that become the logo.** The preloader counts 1997 → today, then its three brand stars fly into the navigation logo while the page wipes in. Moving between pages, a royal-blue curtain with the same stars carries you across.
5. **Enquiry cart.** It replaces the old site's broken "Enquiry Cart". Add products with carton quantities, and the cart is saved in the browser. It sends a formatted quote request by **email** or **WhatsApp** to the numbers already listed on the site.

## Audit of the current silverpot.org

What was found, and how this prototype handles it:

| Finding on silverpot.org | In this prototype |
| --- | --- |
| **Injected spam**: casino/gambling paragraphs and links (Spanish and German text, "duospin casino", "Baxterbet", "superbet"…) inside the About section and footer, which suggests the WordPress install is **compromised**. | Removed. **Recommend an urgent security clean-up of the live WordPress site.** |
| Contact form shows a raw shortcode (`[wpforms id="7"]`) instead of a form | Working contact form (email / WhatsApp hand-off) |
| Product pages (`?product=…`) redirect to the homepage; no product details exist | Full quick-view detail for every product, with shareable deep links |
| Leftover theme demo media (a plant-store template: sofas, plants, placeholders) | Only real Silver Pot photography is used |
| Social icons link to nothing (empty `href`) | Left out until real profile URLs exist, so there are no dead links |
| Duplicate listings (two "30CM × 75 SQ.FT", two "30CM × 150/300 M", two "45CM × 150/300 M") | Merged into single products (multiple photos where they existed). Catalogue: **26 products** (13 containers, 4 platters, 9 foil) |
| "45CM × 150/300 M" had no photo | Illustrated foil-roll placeholder, marked "Photo soon" |

All copy is based on the live site's own content (About, Contact, product names, "We deliver the quality you deserve", "Secure Payment / Delivered With Care / Excellent Service"). Facts that the live site does not publish, such as **dimensions, capacities and carton quantities**, are shown as **"On request"** rather than invented. Fill them in `assets/js/data.js`.

## Structure

```
index.html              Home / brand story
products.html           Catalogue
assets/css/style.css    Design system and all components
assets/js/data.js       Product catalogue data (edit here)
404.html                Not-found page (foil shader)
assets/js/core.js       Smooth scroll, nav, cursor, reveals, theme morphing, chapters,
                        page transitions, accessible dialogs, enquiry cart
assets/js/foil.js       WebGL liquid-foil shader
assets/js/anatomy.js    three.js 3D container (ES module)
assets/js/home.js       Homepage choreography (GSAP ScrollTrigger)
assets/js/catalog.js    Catalogue filters, search, quick view
assets/img/products/    Product photos, background-removed (WebP)
assets/vendor/          GSAP 3 + ScrollTrigger, Lenis, three.js (vendored, no CDN needed)
```

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. A local server is needed because the 3D module uses ES imports.

## Accessibility and performance

- Honours `prefers-reduced-motion`: no smooth scroll or preloader, and pinned sections become static.
- Semantic landmarks, a skip link, and labelled controls. Product cards use a real button for quick view, with the add button as a separate control.
- Menu, enquiry drawer and quick view are proper dialogs: the rest of the page is made inert, focus is trapped and returned, Esc closes the top one, and arrow keys page through products in quick view.
- WebGL renders at reduced resolution, pauses off-screen, and the foil shader lowers its own resolution further if frames run slow. If WebGL is unavailable, the page falls back to the product photo.
- Product images are background-removed WebP files, about 20–90 KB each.

## What changed in v2

- **Motion:** stars-to-logo preloader, page transitions, per-letter hero intro with a glint, a chapter indicator with page progress, outlined numerals drifting behind the collection panels, a light band that sweeps the foil, a 3D orbit of products in the catalogue hero, a chrome sheen clipped to each product's silhouette, and footer letters that lift on hover.
- **3D anatomy:** a pulsing hotspot tracks the part being described, the light cycles hot-to-cold on "Oven to freezer" and turns star-yellow on the last step, the shadow no longer flickers against the base, and the lid logo redraws once the brand font loads.
- **Fixes:** deep links like `index.html#contact` land in the right place after the pinned sections are built; catalogue filters scroll to the grid reliably; the mobile enquiry button is a clean outline with a yellow count; Open Graph image URLs are absolute; dead social links are removed; leftover loader markup is gone.
