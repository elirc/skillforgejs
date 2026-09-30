# 14 - Keep catalog filters consistent while requests overlap

Catalog navigation is a state-management problem as well as a query problem. A learner can type a search, change language, and navigate backward before an earlier response arrives. Correct filtering alone does not prove that the interface preserves the latest intent. Read [catalog-model.ts](../../../src/features/catalog/catalog-model.ts), [the navigation hook](../../../src/features/catalog/use-catalog-navigation.ts), [catalog queries](../../../src/features/catalog/queries.ts), and [catalog model tests](../../../tests/unit/catalog-model.test.ts). This chapter separates the pure filter contract from proposed browser race experiments.

## Define the population before paging

CatalogCourse is an aggregate view with course metadata, total and completed lesson counts, estimated minutes, status, and optional next lesson. The pure filter operates over these course aggregates rather than loading every lesson body into the browser. The model declares a catalog page size of twelve and an outline size of sixty. Those constants describe separate result surfaces, so do not assume a course page and its lesson outline use the same pagination unit.

A search query is trimmed and lowercased. Searchable aggregate text includes title, description, topic tags, and outcomes. A supplied set of lesson-matching course ids can also satisfy the query. Language, difficulty, tag, status, and collection filters are then combined conjunctively. A course matching the title still disappears when it fails the selected language. This is a useful place to use a truth table instead of reasoning from a screenshot.

Collection classification has precedence. A practice slug or practice-variants tag wins first, followed by workshops, system-design, fundamentals-deep-dive, and finally foundations. A course carrying several category tags is assigned through that order. A proposed multi-collection design would require a different representation; the current helper chooses one collection for filtering. Document precedence with an overlapping-tag case rather than assuming tags are mutually exclusive.

## Sorting and status have edge cases

Title sorting uses localeCompare. Shortest sorting compares minutes. Other sort values leave the filtered order intact. A course with equal duration to another can therefore depend on the incoming order rather than an explicit secondary title key in this helper. If deterministic tie-breaking is a new requirement, specify it and test it rather than attributing it to the existing comparator.

progressStatus checks done equal to zero first, then done equal to total, and otherwise returns in-progress. Consequently zero done out of zero total is not-started under this helper. A malformed aggregate with done greater than total does not become completed merely because it exceeds the target. Those are direct consequences of branch ordering; whether such aggregates should occur is another upstream data question.

pageNumber converts its input with Number, checks finiteness, floors it, and clamps it between one and the available upper bound with at least one page. A negative input becomes one; a fractional value rounds down before clamping; an invalid numeric string becomes one. An empty string converts to zero and is then clamped. Understanding that exact behavior prevents inconsistent URL handling between a test and a UI control.

## Local typing and requested navigation are different states

The navigation hook stores the visible query in component state and keeps a mutable URLSearchParams intent. It also records the last observed server parameters and a bounded set of requested targets. This allows it to distinguish responses to its own navigation from external changes. An older server response should not automatically overwrite a newer unsubmitted search draft or filter intent.

Search updates the local query immediately, updates the intended parameters, removes page, and schedules navigation after three hundred milliseconds. When the timer fires, it reads the latest intent rather than the render that captured the keystroke. That detail matters if the learner changes another filter during the debounce interval. The eventual navigation should combine the latest values instead of reviving an old language or query.

Direct filter updates clear the pending timer, copy current intent, modify or remove the selected key, and remove page unless the changed key is page itself. Empty values and all selections remove filters; recommended sorting removes the sort parameter. Navigation uses router.replace without scrolling. These choices make the URL represent current filters while avoiding a history entry for every keystroke.

## A worked overlapping-intent trace

Start on page four with language all and an empty query. The learner types transaction. The local text updates, intended query becomes transaction, and page is removed. Before the debounce fires, the learner selects C#. The direct update cancels that timer and navigates using the latest intent, including the query and selected language. The page remains reset because the result population changed.

Now imagine an older response from a prior request arrives. The hook's observed/requested bookkeeping is intended to avoid replacing the current intent with that stale response. A browser test must control response order to establish the visible behavior. A pure unit test of filterCourses cannot prove the hook handled an out-of-order navigation response. Conversely, a race test that checks only final text does not prove every server filter predicate is correct.

The requested-target set is bounded to recent entries rather than growing forever. Browser popstate handling clears the timer, restores intent from window.location.search, clears remembered requests, and restores the query text. This is a separate transition from receiving a server response. A useful experiment includes back navigation with an unsubmitted search draft, not just ordinary forward filtering.

## Design evidence at two levels

At the model level, create small aggregates that each differ in one relevant property. Include one course whose lesson matches the search even though aggregate text does not, one with overlapping collection tags, and a zero-total course. Predict the filtered ids and order. Keep expected results independent from calling the same filter a second time with slightly different syntax.

At the browser level, observe query text, selected filters, resulting URL, current page, and visible course ids. Control debounce and response order through the testing framework's appropriate mechanisms rather than arbitrary long sleeps. State whether the test simulates navigation responses or exercises a running server. These forms of evidence answer different questions about the same journey.

## Worked population table: matching text is only the first gate

Create three aggregate courses for a proposed pure test. Course A has transaction in its title, language csharp, and a workshops tag. Course B has no matching aggregate text, language sql, and its id appears in lessonMatches. Course C has transaction in its outcomes, language csharp, and both practice-variants and workshops tags. With only the query, all three match. Add language csharp and B is removed. Add collection workshops and C is removed because practice classification takes precedence. The final population is A.

This small table exposes three different mistakes: ignoring lesson matches, combining filters with an unintended OR, and treating collection tags as independent memberships. A single course that satisfies every filter would not distinguish any of those implementations. The expected result should list ids, not merely a count of one, because an incorrect filter could return the wrong single course and still satisfy a count assertion.

Next request a page beyond the maximum after narrowing the population. pageNumber clamps the numeric request, while the navigation hook normally removes page when a filter changes. These are complementary protections at different boundaries. The server-side model can handle a manually edited or stale URL even when the ordinary UI would have reset it first. Testing only clicks omits direct URL inputs; testing only pageNumber omits whether the interface constructs the intended URL.

For a proposed browser case, begin on a later page of a broad result set, type the query, and change collection before the debounce completes. Assert both the final course identity and the absence of a stale page parameter. Then navigate backward and inspect whether the query input agrees with the restored URL. The sequence adds evidence about coordination that the pure population table intentionally cannot supply.

When recording the browser trace, preserve the sequence of intended URLs as well as the final URL. Two implementations can reach the same final screen while one briefly requests a stale combination that wastes work or flashes incorrect results. That intermediate observation is useful when diagnosing coordination, even if the final population assertion passes.

## Independent practice

Exercise EC14-A, filter worksheet, is worth six points. Build four course aggregates and a lesson-match set. Combine a query, language, and collection filter, then predict the resulting ids. Include one overlapping-category course and justify its selected collection through precedence.

Exercise EC14-B, URL boundaries, is worth six points. Predict pageNumber for a negative value, a fractional value, a nonnumeric string, and a page above the maximum. Explain why changing a filter removes page while changing page itself does not. Include the zero-total progress status case.

Exercise EC14-C, race experiment, is worth eight points. Specify the typing-then-language-change trace and a late older response. List the URL and UI assertions and explain how a back-navigation case differs. Mark the browser experiment proposed until it is actually implemented and run.

Continue with [recommendations and mastery](15-RECOMMENDATIONS-AND-MASTERY-EVIDENCE.md), where aggregates influence the next suggested activity. Use [the solution guide](SOLUTIONS-11-20.md) to check your interpretation of state ownership and filtering precedence.
