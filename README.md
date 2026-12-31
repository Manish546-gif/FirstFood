# First Foods frontend

Use Node 24. Run npm ci, then npm run dev. Run npm run lint and npm run build for a production build in dist. For the self-contained meeting file run npm run build -- --mode offline --outDir offline and open offline/index.html in Chrome. Use the normal build for deployment so photos can load independently.

The supplied agent.md and Figma website frames informed spacing and typography. src/photos contains optimized WebP exports from Figma page 234:146 (W1–W8). src/copy.json holds Figma copy grouped by template. src/catalog.js maps the eleven products. Only home has a dedicated mobile source design. Other responsive layouts are adaptations.

Demo path: Home → Explore the range → Penne → 1 kg → Add to enquiry bag → Send enquiry. Try search, Miss Crunch, For Business and Contact. Use dummy data only.

src/leads.js leaves integration settings empty. Enquiries are JSON in browser localStorage under firstFoods.leads. Storage is per browser and origin. Clear that key after the demo. No external delivery. The bag lasts for the current session in memory. Before going live implement authenticated staff access, server validation, retention and privacy controls, real stockist data, contact details and approved product specifications. Configure the leads POST URL and WhatsApp link. Stockist lookup currently offers a contact fallback only. No admin, payment or live CRM service is included.

Source archive omits node_modules, build output and the original large Figma document. Keep the original ZIP as the design archive.
