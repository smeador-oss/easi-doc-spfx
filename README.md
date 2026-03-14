# easi-doc for SharePoint (SPFx)

A documentation and data catalog portal that runs as a SharePoint Framework web part. Create, organize, and browse documentation portals — all stored natively in SharePoint document libraries and lists.

## What It Does

- **Multiple portals** — Organize documentation into separate portals (e.g., "Engineering Docs", "Data Catalog", "IT Policies"), each with its own sections and pages
- **Markdown pages** — Write and edit documentation in Markdown with syntax highlighting and a live table of contents. Supports `.txt` and `.md` files (`.txt` recommended for Copilot agent compatibility)
- **JSON data catalogue** — Upload JSON files to create searchable, tabular data views
- **Full-text search** — Powered by SharePoint's built-in Search API across all portal content
- **Admin CRUD** — Site owners can create/edit/delete portals, sections, and pages directly from the UI
- **Welcome page customization** — Upload hero banner images and configure quick-link cards for each portal's landing page
- **Drag-and-drop upload** — Drop `.txt`, `.md`, or `.json` files onto the content area to upload them to a portal
- **Branding** — Themed with corporate colors, logo, and fonts via web part property pane
- **About panel** — Info icon in the header provides contextual help and app documentation

## How It Works

### Architecture

The web part is a single-page app rendered inside a SharePoint full-page web part. It uses:

| Layer | Technology |
|-------|-----------|
| UI | React 17 + Fluent UI React 8 |
| Storage | SharePoint document libraries + lists (via PnP JS) |
| Auth | Azure AD (automatic via SharePoint context) |
| Search | SharePoint Search REST API |
| Build | SPFx 1.22.2 / Heft / Webpack 5 |

### SharePoint Data Model

The web part auto-creates three items in Site Contents on first load:

| Name | Type | Purpose |
|------|------|---------|
| **EasiDocContent** | Document Library | Stores all portal files in `{portalId}/{section}/{page.txt}` folder structure, plus hero images (`_hero.{ext}`) |
| **EasiDocPortals** | Custom List | Portal metadata (title, subtitle, icon, display order, welcome config with hero image URL and cards) |
| **EasiDocContentIndex** | Custom List | Section and page index (UUIDs, parent relationships, ordering, content type) |

### Component Structure

```
EasiDocWebPart.ts          → SPFx entry point, initializes PnP JS
└── EasiDoc.tsx             → Creates services, wraps app in context provider
    └── AppProvider.tsx      → State management (portals, navigation, admin, theme)
        └── AppShell.tsx     → CSS Grid layout + admin dialogs + drag-and-drop zone
            ├── Header       → Logo, portal tabs, search bar (Ctrl+K), info/about panel
            ├── NavTree      → Collapsible sidebar (portals → sections → pages) with admin kebab menus
            ├── ContentArea  → View router
            │   ├── Dashboard       → Portal cards overview + "Create Portal" card (admins)
            │   ├── PortalWelcome   → Hero banner image + quick-link cards
            │   ├── MarkdownViewer  → Rendered markdown + heading extraction
            │   ├── JsonCatalogue   → Table cards with column grids
            │   ├── SearchResults   → Full-page search results
            │   └── DropZone        → Drag-and-drop file upload overlay (admins)
            ├── TableOfContents     → Right rail, tracks scroll position
            └── Admin dialogs
                ├── PortalDialog    → Create/edit portal + hero image + cards editor
                ├── SectionDialog   → Create/rename section
                ├── PageEditor      → Create/edit page content
                ├── UploadDialog    → Multi-file upload with section targeting
                └── ConfirmDialog   → Delete confirmations
```

### Permissions

- **Site owners** → Full admin (create/edit/delete portals, sections, pages)
- **Site members** → Read-only access to all portal content
- No custom auth — permissions are inherited from SharePoint

## Deployment

### Prerequisites

- SharePoint Online (Microsoft 365)
- A **site-collection app catalog** on your target site (requires a SharePoint admin to run `Add-SPOSiteCollectionAppCatalog`)
- **Site Owner** or **Site Collection Administrator** permissions to upload the app

### Steps

1. **Upload** `easi-doc-spfx.sppkg` to the site's App Catalog (Site Contents > Apps for SharePoint > Upload)
2. **Deploy** when prompted ("Do you trust easi-doc-client-side-solution?")
3. **Add the app to your site** — Site Contents > New > App > find "easi-doc-spfx-client-side-solution" > Add
4. **Add the web part to a page** — Edit any site page > click **+** > search "EasiDoc" (listed under the Advanced category) > add it
5. **Publish the page** — The web part auto-creates the document library and lists on first render

### Updating

To deploy a new version, upload the updated `.sppkg` to the App Catalog with "Add as a new version to existing files" checked. The web part updates automatically on all pages where it's used.

## Development

### Requirements

- Node.js 22.x LTS
- npm

### Commands

```bash
# Install dependencies
npm install

# Start dev server (opens SharePoint workbench)
npm run start

# Production build
npm run build

# Quick build only (no packaging)
npx heft build --clean

# Clean
npm run clean
```

### File Types

| Extension | Content Type | Notes |
|-----------|-------------|-------|
| `.txt` | Markdown | **Default for new pages.** Recommended because M365 Copilot agents can read `.txt` files from SharePoint but cannot read `.md` files. |
| `.md` | Markdown | Also supported for legacy content. Rendered identically to `.txt`. |
| `.json` | JSON Data | Rendered as searchable, sortable data catalogue tables. |
| `_hero.*` | Image | Hero banner image for a portal's welcome page (stored in the portal's root folder). |

### Web Part Properties

Configurable via the SharePoint web part property pane (edit page > select web part > property pane):

| Property | Default | Description |
|----------|---------|-------------|
| Application Name | `easi-doc` | Displayed in the dashboard header |
| Subtitle | `Documentation Portal` | Shown below the app name on the dashboard |
| Document Library Name | `EasiDocContent` | Name of the document library for content storage |
| Primary Color | `#0078d4` | Brand primary color (hex) |
| Accent Color | `#d83b01` | Brand accent color (hex) |

### Project Structure

```
easi-doc-spfx/
├── src/webparts/easiDoc/
│   ├── EasiDocWebPart.ts              — SPFx entry point
│   ├── components/
│   │   ├── Admin/                     — CRUD dialogs (PortalDialog, SectionDialog, PageEditor, UploadDialog, ConfirmDialog)
│   │   ├── ContentArea/               — Page renderers + DropZone
│   │   ├── Header/                    — Header + SearchBar + About panel
│   │   ├── RightRail/                 — Table of contents
│   │   └── Sidebar/                   — Navigation tree
│   ├── context/                       — React context + state (AppContext, AppProvider)
│   ├── services/                      — SharePoint API services (SharePointService, PortalService, ContentService, SearchService)
│   ├── models/                        — TypeScript interfaces (IPortal, ISection, IPage, IWelcomeConfig, etc.)
│   ├── utils/                         — Markdown utilities
│   └── assets/                        — Logo and static images
├── config/                            — SPFx build configuration
└── teams/                             — Teams app icons
```

## Solution

| Solution | Author |
|----------|--------|
| easi-doc-spfx | Steven Meador (smeador@protonmail.com) |

## License

MIT
