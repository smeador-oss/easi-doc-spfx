# easi-doc-spfx — Project Context for Claude

## What This Project Is

easi-doc-spfx is a **SharePoint Framework (SPFx) version** of easi-doc — a documentation and data catalog portal. It reimplements the core easi-doc experience as a full-page SharePoint web part, using SharePoint document libraries for storage and Azure AD for authentication.

The original easi-doc is a standalone Windows app (Node.js/Express + vanilla JS). This SPFx version targets organizations already using Microsoft 365/SharePoint Online.

- **Version**: 0.0.1
- **Author**: Steven Meador <smeador@protonmail.com>
- **License**: MIT
- **SPFx Version**: 1.22.2
- **Related project**: [easi-doc](../easi-doc/) (standalone portable version)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | SharePoint Framework (SPFx) 1.22.2 |
| Frontend | React 17, TypeScript 5.8, Fluent UI React 8 |
| Build | Heft (Rush Stack), Webpack 5 |
| Storage | SharePoint document libraries + lists |
| Auth | Azure AD (via SharePoint context — no custom auth) |
| Search | SharePoint Search API |
| Styling | SCSS modules (SPFx convention) |
| Node.js | 22.x LTS (required by SPFx 1.22) |

## Key Conventions

- **TypeScript required** — SPFx mandates TypeScript for web parts.
- **React 17** — SPFx 1.22 ships with React 17 (not 18+). Do not upgrade.
- **Fluent UI React 8** — Use `@fluentui/react` v8 for UI components (SPFx-compatible version).
- **SCSS modules** — Component styles use `*.module.scss` with generated TypeScript typings.
- **Heft build system** — SPFx 1.22 uses `heft` (not gulp). Commands: `npm run build`, `npm run start`.
- **No CDN dependencies** — Everything is bundled by Webpack.

## Node.js Version Management

This project requires Node.js 22.x LTS. The standalone easi-doc project uses Node 24.x.

```
# Switch to Node 22 for SPFx work:
nvm use 22.14.0

# Switch back for easi-doc work:
nvm use 24.11.1
```

**nvm-windows** is installed at `C:\Users\steve\AppData\Local\nvm\`.
When running nvm from bash, set the env var: `NVM_HOME="C:\\Users\\steve\\AppData\\Local\\nvm"`
The PATH must include `/c/nvm4w/nodejs` for the active Node version.

## Directory Structure

```
easi-doc-spfx/
├── src/
│   └── webparts/
│       └── easiDoc/
│           ├── EasiDocWebPart.ts           ← Web part entry point
│           ├── EasiDocWebPart.manifest.json ← Web part manifest
│           ├── components/
│           │   ├── EasiDoc.tsx              ← Root React component (creates services, wraps in AppProvider)
│           │   ├── AppShell.tsx             ← CSS Grid layout + admin dialogs + DropZone
│           │   ├── Admin/                   ← PortalDialog, SectionDialog, PageEditor, UploadDialog, ConfirmDialog
│           │   ├── ContentArea/             ← Dashboard, PortalWelcome, MarkdownViewer, JsonCatalogue, SearchResults, DropZone
│           │   ├── Header/                  ← Header (logo, portal tabs, SearchBar, About panel)
│           │   ├── RightRail/               ← TableOfContents
│           │   └── Sidebar/                 ← NavTree
│           ├── context/                     ← AppContext, AppProvider, useAppContext
│           ├── services/                    ← SharePointService, PortalService, ContentService, SearchService
│           ├── models/                      ← IPortal, ISection, IPage, IWelcomeConfig, IAppConfig, etc.
│           ├── utils/                       ← markdownUtils
│           ├── assets/                      ← Logo and static images
│           └── loc/                         ← Localization strings
├── config/
│   ├── config.json                         ← Build config
│   ├── package-solution.json               ← Deployment config (bump version here before packaging)
│   ├── serve.json                          ← Dev server config
│   ├── rig.json                            ← Heft rig config
│   ├── sass.json                           ← Sass build config
│   └── typescript.json                     ← TypeScript build config
├── teams/                                  ← Teams app icons
├── .eslintrc.js                            ← ESLint config
├── tsconfig.json                           ← TypeScript config
├── package.json
├── README.md                               ← User-facing documentation
└── CLAUDE.md                               ← This file (project context for Claude)
```

## Build & Run

- **Dev mode**: `npm run start` → opens local workbench + SharePoint workbench
- **Build**: `npm run build` → production build (runs heft test + package-solution)
- **Clean**: `npm run clean`
- **Quick build only**: `npx heft build --clean`

## Architecture Decisions

### Storage: SharePoint Document Libraries

Mirrors easi-doc's filesystem model:

| easi-doc | SharePoint Equivalent |
|----------|----------------------|
| `portals/{id}/` folder | Document library or folder in a library |
| `portals/{id}/portal.json` | List item in a Portal Metadata list |
| `portals/{id}/{section}/` | Subfolder in document library |
| `portals/{id}/{section}/page.txt` | File in document library (.txt default for Copilot compatibility) |
| `portals/{id}/_hero.{ext}` | Hero banner image in portal root folder |
| `config.json` | SharePoint list (single row) or web part properties |
| `data/admins.json` | Azure AD (no custom auth needed) |
| `content-index.json` | Sections + Pages SharePoint lists (UUID-based) |

### Auth: Azure AD (Built-in)

No custom auth layer. SharePoint context provides:
- Current user identity
- Permissions (site owners = admin, members = read)
- No login/logout flow needed

### Search: SharePoint Search API

SharePoint automatically indexes content in document libraries. Use the built-in Search REST API for full-text search across portals.

### LLM / Ask My Docs: Phase 2

Deferred — requires Azure Functions for secure API key handling. The user currently has M365 only (no Azure subscription).

## Data Model (from easi-doc)

### Portal (IPortal + IWelcomeConfig)
```typescript
interface IPortal {
  id: string;          // PortalId slug (e.g., "getting-started")
  title: string;
  subtitle: string;
  icon: string;        // Icon name (e.g., "book", "database")
  order: number;       // Sort order (default 999)
  welcomeConfig?: IWelcomeConfig;
}

interface IWelcomeConfig {
  title: string;
  subtitle: string;
  heroImage?: string;  // Server-relative URL to banner image in doc library
  cards: IWelcomeCard[];
}

interface IWelcomeCard {
  title: string;
  description: string;
  icon: string;
  link: string;        // relative path to content file
}
```

### Content Index (Sections + Pages)
```typescript
interface ContentIndex {
  portalId: string;
  version: number;
  generatedAt: string; // ISO 8601
  sections: Section[];
}

interface Section {
  id: string; // UUID v4
  title: string;
  path: string; // folder name
  order: number;
  pages: Page[];
}

interface Page {
  id: string; // UUID v4
  title: string;
  path: string; // relative path from portal root
  type: 'md' | 'json';
  order: number;
  createdAt: string; // ISO 8601
  modifiedAt: string; // ISO 8601
}
```

### Global Config
```typescript
interface AppConfig {
  name: string;
  subtitle: string;
  logo: string;
  colors: {
    primary: string; // hex
    accent: string;  // hex
  };
}
```

## Development Phases

### Phase 1: Core Documentation Portal (COMPLETE)
- [x] SharePoint data service layer (PnP JS for SP REST API)
- [x] Portal discovery (read from SP list/library)
- [x] Navigation tree (sections + pages from SP)
- [x] Markdown rendering (marked.js) with syntax highlighting
- [x] JSON data catalog renderer
- [x] Full-text search via SP Search API
- [x] Admin CRUD (portals, sections, pages — for site owners)
- [x] Drag-and-drop + file picker upload (.txt, .md, .json)
- [x] Hero banner images for portal welcome pages
- [x] Welcome cards editor (quick-link cards on portal splash screens)
- [x] About/help panel (info icon in header)
- [x] Branding via web part property pane (colors, app name, subtitle)
- [x] .txt file extension support (Copilot agent compatibility — .txt is the default for new markdown pages)

### Phase 2: Ask My Docs (requires Azure)
- [ ] Azure Functions backend for LLM API calls
- [ ] Azure Key Vault for API key storage
- [ ] Chat panel UI
- [ ] LLM config panel
- [ ] RAG retrieval using embeddings

## Common Patterns

- **SharePoint context**: Access via `this.context` in WebPart, pass to React components via props.
- **PnP JS**: Use `@pnp/sp` for SharePoint REST API calls (lists, libraries, search).
- **State management**: React Context for app-wide state (current portal, theme, user permissions).
- **Error handling**: Consistent error boundary + toast notification pattern.
- **Permissions**: Check `this.context.pageContext.web.permissions` for admin features.
