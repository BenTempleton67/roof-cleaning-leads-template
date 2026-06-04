# Roof Cleaning Leads — Landing Page Template System

This repo is a master template for generating high-converting landing pages for UK exterior cleaning businesses. Every client gets their own repo (copy of this template). Fill in the client brief and you get a ready-to-deploy Netlify page.

---

## File Structure

```
(client-repo)/
├── index.html                  Single-file page. All CSS and JS inline.
├── netlify.toml                Build config, security headers, function path
├── netlify/
│   └── functions/
│       └── meta-capi.js        Server-side Meta Conversions API
└── images/
    └── *.webp                  Client's WebP images (before/after, badges)
```

The `examples/` folder in the template repo shows three filled-in demos. When deploying a real client, copy `index.html`, `netlify/`, and `netlify.toml` to a fresh repo.

---

## Config and Environment Variables

Two places to set values:

### 1. In index.html — `window.CLIENT` object (top of `<script>` block)
These values appear in browser source — that is intentional. Meta Pixel ID and Formspree ID are always visible in client-side code.

```js
window.CLIENT = {
  pixelId:     'REPLACE_META_PIXEL_ID',
  formspreeId: 'REPLACE_FORMSPREE_ID',
};
```

Also update the noscript pixel URL — search for `REPLACE_META_PIXEL_ID` in the HTML.

### 2. In Netlify dashboard — Site settings > Environment variables
These values never appear in HTML or client-side JS.

| Variable             | Where used                       | Notes                                    |
|----------------------|----------------------------------|------------------------------------------|
| `META_ACCESS_TOKEN`  | netlify/functions/meta-capi.js   | Conversions API system user token        |
| `META_DATASET_ID`    | netlify/functions/meta-capi.js   | Usually same number as Pixel ID          |
| `TEST_EVENT_CODE`    | netlify/functions/meta-capi.js   | Test event code — remove before go-live  |

---

## Tracking Setup — Critical

Both browser-side and server-side events must fire on form submission. They are deduplicated by matching `event_id` values.

### Browser-side (Meta Pixel)

```js
// PageView — fires on page load
fbq('init', window.CLIENT.pixelId);
fbq('track', 'PageView');

// Funnel Completed — fires on form submission
// IMPORTANT: this is a custom event, use trackCustom not track
// IMPORTANT: event name is exactly "Funnel Completed" — capital F, capital C, space between
fbq('trackCustom', 'Funnel Completed', { eventID: eventId });
```

### Server-side (meta-capi.js)

The CAPI payload has two critical structural requirements:

**1. `test_event_code` must be at the TOP LEVEL of the payload object — not inside `data[0]`.**

```js
// CORRECT
const payload = {
  test_event_code: process.env.TEST_EVENT_CODE,  // <-- top level
  data: [{
    event_name: 'Funnel Completed',
    event_id: eventId,
    // ...
  }]
};

// WRONG — test events will not fire
const payload = {
  data: [{
    event_name: 'Funnel Completed',
    test_event_code: '...',  // <-- wrong: inside data[0]
  }]
};
```

**2. `event_id` must exactly match the browser-side `eventID` for deduplication.**

The browser generates the ID with `crypto.randomUUID()` and passes it to the Netlify function in the fetch body. The function uses it verbatim in the CAPI payload.

### CAPI endpoint

```
POST https://graph.facebook.com/v18.0/{META_DATASET_ID}/events?access_token={META_ACCESS_TOKEN}
```

### User data hashing

Name and phone must be SHA-256 hashed before sending to CAPI. Phone must have all non-digits stripped first. Both must be lowercased and trimmed.

```js
const crypto = require('crypto');
function sha256(value) {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}
```

### fbc and fbp

Read from cookies `_fbc` and `_fbp` in the browser, then pass to the Netlify function. These are set automatically by the Meta Pixel. Include them in `user_data` if present — they improve match quality.

---

## Section Structure and Show/Hide Logic

Sections are shown or hidden using the CSS class `section--hidden` (which sets `display: none !important`). To hide a section, add the class. To show it, remove it.

| Section ID          | When to show                                      |
|---------------------|---------------------------------------------------|
| `#hero`             | Always visible                                    |
| `#form-section`     | Always visible                                    |
| `#services`         | Always visible                                    |
| `#gallery`          | Only if client provides before/after WebP images  |
| `#trust`            | Always visible (sub-elements individually toggled) |
| `#trust-badges`     | If client has badge credentials (insured, years)  |
| `#trust-google`     | If client has Google Business Profile reviews     |
| `#trust-checkatrade`| If client is Checkatrade registered               |
| `#trust-trustpilot` | If client has Trustpilot account                  |
| `#trust-testimonials`| If client has real customer testimonials          |
| `#service-area`     | Always visible                                    |

---

## Copy Style Rules

- Plain-spoken trades copy. Write like you're explaining it on the doorstep, not in a boardroom.
- No emojis anywhere — not in copy, not in code comments.
- No fabricated statistics or invented review counts.
- No corporate fluff: avoid "solutions", "leverage", "comprehensive", "cutting-edge".
- UK spelling throughout: colour, programme, recognised, neighbour, etc.
- Speak to the homeowner's pain: dirty roof, blocked gutters, kerb appeal, property looking tired.
- Urgency without pressure: "we're often booked a few weeks out" not "LIMITED TIME OFFER".
- Call to action is always the same: "Get Your Free Quote".
- Headline structure: pain/outcome first, business name second.

---

## Images

- All images stored in `/images/` as `.webp` files
- All `<img>` tags must have `width` and `height` attributes to prevent layout shift
- All images below the fold must have `loading="lazy"`
- Hero background images (if used) should be served via CSS `background-image` with a low-quality placeholder

---

## Creating a New Client Page

1. Copy `index.html`, `netlify/`, `netlify.toml`, and `images/` to a new repo
2. Replace all `REPLACE_*` placeholders in `index.html`
3. Update `window.CLIENT.pixelId` and `window.CLIENT.formspreeId`
4. Update the noscript pixel URL (search for `REPLACE_META_PIXEL_ID`)
5. Update service dropdown options to match what the client offers
6. Show/hide sections by adding/removing `section--hidden` class
7. Add client images to `/images/` as `.webp` files
8. Set environment variables in Netlify dashboard
9. Deploy from GitHub via Netlify

---

## Testing Checklist (before go-live)

- [ ] All `REPLACE_*` placeholders removed
- [ ] Form submits and shows thank-you message
- [ ] Formspree receives the submission (check Formspree dashboard)
- [ ] Meta Pixel fires PageView (check Meta Events Manager > Test Events)
- [ ] Meta Pixel fires Funnel Completed on form submit (check Test Events)
- [ ] Netlify function fires and appears in Events Manager with matching event_id
- [ ] `test_event_code` removed from Netlify env vars before go-live
- [ ] No sections are showing placeholder `REPLACE_` text
- [ ] Gallery section: hidden if no images, visible if images present
- [ ] Trust sections: only client's actual credentials are shown
- [ ] Phone number is clickable (tel: link) on mobile
- [ ] Form fields all validate correctly
- [ ] Page loads in under 2 seconds on mobile (check Lighthouse)
- [ ] No external fonts or CSS frameworks loaded (check network tab)
- [ ] Privacy Policy and Terms links updated or removed

---

## Iterative Improvement Process

After each client deployment or feedback round:
1. Note what was changed or customised
2. If it's reusable, update the master template
3. If it's client-specific, keep it in the client repo
4. Run the testing checklist before any go-live
