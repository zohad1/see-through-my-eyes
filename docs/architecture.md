# Architecture

```text
             packages/sight                 packages/reader
             two numbers of an eye clinic   what a screen reader says
             │            │                 │
      SVG filter       exact method         │
             │            │    │            │
apps/web ─ tasks      own page │          the screen is off
                               │
packages/look ─ terminal ──────┘
```

There is no server. The site is made of static files, and your times stay in the storage of the browser.

## Folders

```text
packages/sight/     How things look. Pure functions, no browser needed
  src/              vision (the model), live (SVG), picture (exact), colour, chart (letters and a reader)
packages/reader/    listen(page) gives every stop of a screen reader, in order
packages/look/      The terminal tool: takes a picture with Chrome, filters it, checks the texts
apps/web/
  public/clinic/    The clinic, twice. Plain files without a framework, so that anybody can read them
  src/views.ts      The six tasks: questions, repairs, sources
  src/features/     start, task, own
  tests/e2e/        Playwright, on desktop and phone sizes
```

## Decisions

**The clinic is a real page in a frame.** It is not a picture. You can scroll it, enlarge it and use its form, and an accessibility checker finds its mistakes. A test checks that: the usual page has five known kinds of errors, and the repaired page has none.

**Filters are outside the frame.** The clinic does not know that it is filtered. So both pages get exactly the same treatment.

**The code in the results is checked.** A test looks for every line that is shown as "before" or "after" in the files of the clinic.

**Contrast is measured from pixels.** The terminal tool finds the texts in the page, but takes their contrast from the picture. So it does not matter whether text is on a photo or half transparent.

## Security

A content policy allows only files from this site, and pictures that you choose. The filter of your own picture runs in a worker on your device, and a test checks that no request leaves the site.
