---
name: data-sources
description: Find a trustworthy public data source for what the owner wants to show, and plug it in properly. Use when the owner asks "can we pull in data on X", when a slice would be richer with real numbers (population, incomes, prices, employment, company filings, weather, places), or before writing any code that calls an outside data API.
---

# Data sources: real numbers, plugged in properly

Good public data turns a demo into a tool. Statistical agencies and regulators publish it free, and most of it is one request away. The work is in choosing the right series and being honest about what it says. A wrong number shown with confidence is worse than no number.

A data source is an outside service. The stack rule in `CLAUDE.md` applies: one source that answers the question beats three that each answer part of it.

## 1. Start from the question, not the source

Ask the owner, one question at a time:

- "What should someone be able to see or decide with this?" The decision picks the measure.
- "For where, and how fine?" Country, state, county, metro, ZIP, a single company.
- "As of when, and how fresh must it be?" Latest available, a trend over years, or today's value.

Then say back the series you would use, in plain words, before touching an API: "Median household income by county, from the Census Bureau's five-year survey, latest year. It lags about a year and comes with a margin of error." If you cannot say it that plainly, you have not found the right series yet.

## 2. Pick the source

Prefer, in this order: the agency that produces the number; an official aggregator of several agencies; a well-kept open dataset. Avoid scraped sites and any source whose terms you have not read.

A starting menu. Requirements were checked in December 2026 and they change: **read the provider's own documentation before you build**, and trust it over this table.

| For | Source | To use it |
|---|---|---|
| People, households, income, housing, business counts, by place (US) | US Census Bureau Data API | Free key, required on every request |
| Jobs, wages, prices, and inflation (US) | Bureau of Labor Statistics Public Data API | Works without a key at low volume; a free registration key raises the limits |
| Economic time series of almost any kind: rates, GDP, housing, money | FRED, Federal Reserve Bank of St. Louis | Free key, required |
| Public companies: filings and reported financials | SEC EDGAR APIs (`data.sec.gov`) | No key; every request must send a `User-Agent` header naming you and a contact email, and stay under the SEC's request rate |
| Countries compared | World Bank, OECD, IMF, Eurostat open data | Mostly no key; check each |
| Anything else federal | data.gov, the catalog of US government datasets | Varies by agency |
| A city or state | Its open-data portal (most run on Socrata or ArcGIS) | Usually no key at low volume |
| Weather and climate | Open-Meteo; national weather services | Check the terms for commercial use |
| Earthquakes, water, land | USGS | No key |
| Reference facts | Wikidata, Wikipedia | No key; cite it, and never treat it as an authority for a number that matters |

For a research business, the first five rows cover most questions about markets, places, and companies. If the owner's company already licenses a data product, say that using it here is a question for their own data and legal people, not a technical one.

## 3. Understand the number before you show it

Read the series documentation and write down, in the slice file:

- **Definition.** Exactly what is counted, and what is not.
- **Vintage and lag.** The period it covers and when it was published. Show "as of" on screen, always.
- **Geography.** Boundaries change; codes (FIPS, CBSA, CIK) are how you join, never names.
- **Uncertainty.** Survey estimates carry margins of error, which can be large for small places. Show them, or do not show the small places.
- **Adjustment and revision.** Seasonally adjusted or not; nominal or real dollars; whether past values get revised.
- **Comparability.** Two sources rarely define the same thing the same way. Do not put them on one chart without saying so.

If the owner wants a number the source does not really measure, say so and offer the nearest honest one.

## 4. Plug it in

This is its own slice. Its smallest version: one number, from one source, on the page, with its source and its as-of date.

1. **Key, if one is needed.** The owner registers (give them the page and the clicks) and adds the key to the Vercel project's environment variables. It never enters the chat, the repo, or the browser. Add the variable's name to `.env.example`.
2. **Get one real response into the session, without the key.** The session never holds the key, and a cloud session can only reach an allowlist of sites. Which route works depends on the source:
   - **No key needed** (SEC EDGAR, USGS, and others): the owner adds the API's host to the cloud environment's allowed domains (the caret beside the session title, **Edit cloud environment**, **Network access**), and you request it yourself.
   - **The key travels in a request header:** the owner stores it as a **network secret** on the cloud environment (same dialog, **Network secrets**), naming the API's host. The platform then attaches the key to your requests after they leave the session; you call the API and never see the key. Read https://code.claude.com/docs/en/cloud-environments ("Add network secrets") and give the owner the current clicks. If their plan or screen does not offer it, use the paste route below. The key is never pasted into the chat, whatever happens.
   - **The key travels in the URL** (Census and FRED work this way): a network secret cannot attach it. Write out the exact request with `YOUR_KEY` where the key goes, and ask the owner to open it in their own browser with their key and paste back the response. The response is public data, but some APIs echo the request address back inside it: before saving anything, search the paste for the key parameter's name and for any long random string, cut those lines out, and if you found one tell the owner so they can make a new key. Use the provider's documented sample only if the owner cannot do this, and say that you did.

   The live site on Vercel needs none of this: it has the key in its environment. A keyed source you could not call from the session is first exercised for real on the live site, so check it there yourself after the ship, before you tell the owner it works.
3. **One module per source, server side only:** `lib/data/<source>.ts`. It builds the request, checks the response has the shape you expect, and returns typed, plain values. Nothing else in the app knows the API's quirks. Any identification the source asks for (a `User-Agent`, a key) is set here, once.
4. **Save a real response as a fixture** (`lib/data/fixtures/`, a small one) and test the module's parsing against it, including a malformed response and an empty one. Tests never call the network.
5. **Cache it.** Public statistics change monthly or yearly, not per visitor. Cache each response for as long as the data's own release schedule allows, so the app is fast, stays inside the source's limits, and survives the source being down. Read the installed Next.js docs for the current caching API before writing it.
6. **Fail honestly.** When the source is down or slow, the screen says so in the app's own words and shows the last good value with its date if there is one (`ui-standards`, the unhappy paths). Set a timeout; never let a page hang on someone else's server.
7. **Say where it came from.** The source's name, a link, and the as-of date, next to the number. Follow the provider's attribution terms.
8. **If the app exposes the data through its own route,** that route follows the rule for every route: built with `withUser()`, or, if anyone may call it, the file's **first line** is `// public: <the reason>`. `npm run check` rejects anything else. It validates its inputs and cannot be used as a free proxy to hammer the source.

Record the source under *Outside services* in `docs/architecture.md`: what it is for, its limits, where its key lives, how long responses are cached.

## 5. Review

The `security-reviewer` reads any slice that adds a source: the key stays server side, inputs that reach the request are validated, the response is treated as untrusted data, and a stranger cannot drive up usage. The `contrarian-reviewer`, reading the slice, is asked one extra thing: does this number mean what the screen says it means?

## When public data is not enough

Some questions need paid or licensed data. Say so plainly, name what kind of provider sells it, and stop: choosing and paying for a data vendor is the owner's decision, and a new tool under the stack rule.
