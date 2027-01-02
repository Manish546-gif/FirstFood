# First Foods

React storefront and owner workspace for La Molina and Miss Crunch. Use Node.js 24 with npm.

## Local development

Run `npm ci`, then `npm run dev`. Open the displayed localhost URL, or append `/#admin` for the dashboard. Local development automatically grants owner access only on the loopback interface. Keep this server local. Do not expose it through a proxy. Local data and uploaded files stay under .local and are separate from production.

## Operations

- Products supports both brands, pack sizes, price in whole INR per pack, images up to 3 MB each, optional product details, manual stock, homepage features, sorting, archiving and restoring. The original 11 products use src/products.json defaults until edited.
- Lead inbox captures contact, wholesale, trade list, product and bag enquiries. Filter by stage or due date, record notes and follow-ups, export the filtered rows and create orders. Customers are grouped by email where present or phone otherwise. Follow-ups are visible in the dashboard, with no scheduled outbound messages.
- Orders are manually entered single-product records. Update payment and fulfilment after external confirmation. Payment statuses do not charge or refund customers. Order changes do not adjust manual stock.
- Stockists controls PIN code search. Storefront manages the first banner, announcement and WhatsApp contact number. Reopen the storefront to see changes made in another tab.
- Data entered in the legacy local demo stays in that browser. No automatic import is performed.

## Build and test

Run `npm test`, `npm run lint` and `npm run build`. The client is in dist/client and the backend Worker is dist/server/index.js. Use npm run preview locally. Deploy the client assets and Worker together. Provision D1 as DB, R2 as BUCKET and set the ADMIN_EMAIL secret to the owner's verified sign-in email. Run drizzle migrations in order. Use npm run db:generate after editing server/schema.js. The production identity gateway must strip untrusted identity headers and supply verified oai-authenticated-user-id and oai-authenticated-user-email. Never expose the Worker directly with client-supplied identity headers. The hosting manifest is private and excluded from GitHub.

The API provides GET /api/catalog, GET /api/stockists?pin=302001 and POST /api/leads. Owner endpoints are GET /api/admin, POST /api/admin/images and POST or PUT under /api/admin/products, leads, stockists, orders and settings. Mutations require the same origin and X-First-Foods header set to 1. Include the current rev when updating records. Never commit customer records, local databases, uploads or credentials.

## Sales workflow

The owner can record offline leads in Lead inbox, filter by brand or stage and review overdue or upcoming work in India time. Closing a lead clears its reminder. CSV exports include only filtered leads and may contain private customer information.

New basket enquiries include validated pack IDs, sizes and quantities. Each line can prefill one order. Creating an order from an enquiry saves pending lead edits first. Review the current price and save the order separately. Older text enquiries still allow manual order entry. The dashboard does not send messages, collect payments or reserve stock.

The Vercel configuration here serves the static client. For live CRM access use the authenticated Worker deployment with its database and storage bindings. Never forward client-provided identity headers to an owner endpoint.
