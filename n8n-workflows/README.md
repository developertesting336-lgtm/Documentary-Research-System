# Website Scraping to Script - DEV 1 (n8n Workflow)

Phase 1 n8n automation workflow for the **Documentary Research System**. Integrates with the deployed Express/Axios/Cheerio scraping API on Vercel, validates the response contract, and cleans/structures untrusted scraped content for downstream Gemini analysis.

## Workflow Details

- **Workflow Name:** `Website Scraping to Script - DEV 1`
- **n8n Version Compatibility:** `1.123.106` Self-Hosted (Code node v2, HTTP Request node v4.3)
- **Status:** Inactive during development (`active: false`)

## Node Pipeline

1. **Manual Trigger** (`n8n-nodes-base.manualTrigger` v1)
   - Starts the workflow manually during development and testing.
2. **Fetch Website Scraped Data** (`n8n-nodes-base.httpRequest` v4.3)
   - **Method:** `POST`
   - **URL:** `https://documentary-research-system.vercel.app/api/scrape/static`
   - **Body:** JSON (`{"url": "https://www.baselineitdevelopment.com/"}`)
   - **Timeout:** `60000` ms
   - **Retry On Fail:** `OFF`
   - **On Error:** `Stop Workflow`
   - Handles `HTTP 201 Created` as a successful response.
3. **Validate Scraping Response** (`n8n-nodes-base.code` v2)
   - Verifies `success === true` and `data` is a plain object.
   - Verifies `data.url` is a valid HTTP/HTTPS URL.
   - Verifies content availability across `data.main_content`, `data.paragraphs`, or `data.raw_text`.
   - Throws descriptive validation errors on malformed, empty, or failed responses to halt execution.
4. **Clean and Prepare Scraped Data** (`n8n-nodes-base.code` v2)
   - Extracts `website_title`, `website_url`, and original `scraping_id`.
   - Uses `main_content` as primary content, with `paragraphs` and `raw_text` as fallbacks.
   - Removes duplicate paragraphs, excessive whitespace, and identifiable navigation/footer noise.
   - Preserves meaningful headings, deduplicated HTTP/HTTPS `source_links`, and `image_urls`.
   - Calculates `word_count` and `character_count`.
   - Treats all scraped content strictly as untrusted source material without inventing facts.
   - Outputs the structured JSON payload (`language: "Hindi"`, `duration_minutes: 3`, `human_review_required: true`, `publication_allowed: false`).

## Deliverables (`D:\documentary-research-system\n8n-workflows`)

- `Website_Scraping_to_Script_DEV_1.json` — Importable n8n workflow JSON with all nodes and connections.
- `Validate_Scraping_Response.js` — Standalone JavaScript source for the validation Code node.
- `Clean_and_Prepare_Scraped_Data.js` — Standalone JavaScript source for the cleaning/preparation Code node.
- `sample-output.json` — Real output captured from a live n8n execution against the Vercel API.
- `README.md` — Documentation for setup, validation, and testing.

## Importing into n8n

1. Open your n8n instance (`http://localhost:5678`).
2. Click **Add workflow** -> **Import from File** and select `Website_Scraping_to_Script_DEV_1.json`.
3. Click **Execute Workflow** to run the pipeline against the Vercel scraping endpoint.
