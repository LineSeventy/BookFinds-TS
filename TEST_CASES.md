# Manual QA test cases

Use a staging environment with the required Supabase tables and test accounts. Record the browser, account state, result, and any screenshots for each run.

| # | Scenario | Steps | Expected result |
|---|---|---|---|
| 1 | Empty search | Open Search and submit with the query blank. | The prompt asks for a title, author, or ISBN; no empty-result error is shown. |
| 2 | Search by title, author, and ISBN | Run a known query with each search field selection. | Matching books appear and each result opens its ISBN detail page. |
| 3 | No matching search result | Search for a value known not to exist. | “No books found. Try another search.” is displayed. |
| 4 | Typo-tolerant search | Search for a known book title with a small typo. | Fuzzy matching returns the intended book when available. |
| 5 | Search pagination at the last page | Use a query with multiple pages, go to the last page, then try Next. | The last-page results display and Next is disabled; Previous remains available. |
| 6 | Book card price and retailer link | Open a listing with a known price and retailer URL. | The price is displayed in PHP format and View listing opens the retailer URL in a new tab. |
| 7 | Book details price comparison | Open More details for a book with listings in both stores. | Both store prices and outbound listing links appear; the cheaper offer and savings are identified when applicable. |
| 8 | Bookmark while logged out | On a book card, select Bookmark while signed out, then select Log in in the prompt. | The login prompt appears and Log in navigates to the login page. |
| 9 | Incorrect password | Submit the login form with a valid test email and incorrect password. | The authentication error is shown and the user remains signed out. |
| 10 | Protected profile route | Open `/profile` while signed out, then sign in with a valid test account. | The signed-out user is sent to login; a valid session can access the profile. |
