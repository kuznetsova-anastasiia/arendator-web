# Requests feed

Realtors and owners browse active tenant requests on `/feed`. Tenants have no access to the feed.

## API

`GET /api/listings` returns one page of active, not expired listings with the public profile of each tenant.

| Parameter | Example | Rule |
|---|---|---|
| `city` | `kyiv` | Exact city |
| `districts` | `pecherskyi,podilskyi` | Requires `city`. A listing matches if it has one of the districts or no districts at all ("any district") |
| `currency` | `UAH` | Required with a budget filter. Listings in another currency are excluded, amounts are not converted |
| `budgetMin`, `budgetMax` | `15000` | The tenant's range overlaps the selected one: `listing.budgetMax >= budgetMin` and `listing.budgetMin <= budgetMax` |
| `rooms` | `one,two` | The tenant accepts at least one of the options |
| `moveIn` | `asap,within_month` | The tenant needs the home in one of the periods |
| `pets` | `with`, `without` | From the tenant profile: at least one pet, or none |
| `household` | `alone,partner` | From the tenant profile: `alone`, `partner`, `children`, `friends` |
| `sort` | `newest` | `newest` (default), `budget_asc` by `budgetMin`, `budget_desc` by `budgetMax` |
| `page` | `2` | 20 listings per page |

List parameters are comma separated. Unknown parameters and invalid values are rejected with `400 VALIDATION_FAILED`.

Response:

```json
{ "items": [], "total": 23, "page": 2, "pageSize": 20, "pageCount": 2 }
```

The count and the page are read in one transaction, so `total` matches the items. Every order ends with `id`, so pages do not overlap when several listings share a date or a budget.

### Why a budget overlap

A tenant writes a range ("15,000–22,000"), and a realtor also searches by a range. If the realtor looks for 20,000–25,000, this tenant still fits: they are ready to pay 20,000–22,000. Comparing only one end of the range would hide such tenants.

## Frontend

| Piece | Responsibility |
|---|---|
| `composables/useFilters.ts` | Generic two-way sync between filters and URL query parameters |
| `composables/usePagination.ts` | Page from the URL, page buttons with gaps |
| `composables/useFeedFilters.ts` | Feed filter fields and the API parameters builder |
| `stores/feed.ts` | Loads a page, cancels the previous request |
| `components/feed/FeedFilters.vue` | Filters panel |
| `components/listings/TenantSummary.vue` | Tenant avatar, name, household and pets on a card |
| `components/ui/BasePagination.vue` | Page navigation |
| `views/app/FeedView.vue` | `/feed` |

### Filters in the URL

The URL is the single source of truth. The page does not keep its own copy of the filters: it reads them from `route.query` through `useFilters`, and every change is written back with `router.replace`. Because of that:

- a link with filters can be shared or bookmarked;
- a reload keeps the filters;
- the back button after opening a listing returns to the same filters and page.

Each filter field knows how to `parse` its value from the query and how to `serialize` it back. Values that cannot be parsed (`?rooms=castle`, `?moveIn=tomorrow`) are ignored instead of breaking the page. Changing a filter removes `page` from the query, so the user starts from the first page of the new results.

Filters use `router.replace`, so they do not fill the browser history. Pages use `router.push`, so the back button returns to the previous page. The router keeps the scroll position when only filters change and scrolls to the top when the page changes.

### Requests

- The budget is applied 400 ms after the user stops typing. A range where "to" is less than "from" is not applied, the field shows an error.
- When filters change quickly, the store aborts the previous request with an `AbortController`. A slow old response cannot replace newer results.
- If the URL points to a page that no longer exists, the view moves to the last page.

## Not included yet

- "You have already responded" badge: needs responses (stage 5).
- Favorites.
- Sorting by budget compares numbers within each listing's own currency. Use the currency filter to compare budgets in one currency.
