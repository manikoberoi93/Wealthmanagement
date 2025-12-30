# Portfolio Monitoring App

## Overview

A production-grade portfolio monitoring web application that tracks investments across multiple asset classes with real-time price updates. The app fetches live market data for public stocks, ETFs, and cryptocurrencies while supporting manual valuation for private investments. It provides comprehensive portfolio analytics including P/L calculations, IRR (XIRR), and multi-currency support.

Key capabilities:
- Real-time price fetching from CoinGecko (crypto) and Alpha Vantage (stocks)
- Auto-refresh of portfolio values every 60 seconds
- Multi-currency holdings (USD, INR, AED, EUR, GBP) with view currency switching
- Separation between public market assets and private/seed investments
- Apple Stocks-style charts for portfolio visualization
- Portfolio metrics: total invested, current value, P/L, multiple, and IRR

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter for client-side routing (lightweight alternative to React Router)
- **State Management**: Zustand with persistence middleware for app-wide state (view currency, time range, theme, FX rates)
- **Data Fetching**: TanStack Query (React Query) with 60-second refetch intervals for live data
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming (light/dark mode support)
- **Charts**: Recharts for portfolio visualization (area charts, bar charts)

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Structure**: RESTful endpoints under `/api/` prefix
- **Development**: Vite dev server with HMR proxied through Express
- **Production**: Static file serving from built assets

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` (shared between frontend and backend)
- **Migrations**: Drizzle Kit with push-based migrations (`db:push` command)
- **Key Tables**:
  - `holdings`: Investment positions with metadata
  - `settings`: App configuration (singleton pattern)
  - `priceCache`: Cached market prices with TTL
  - `portfolioSnapshots`: Historical portfolio values
  - `cashflows`: Transaction history for IRR calculations

### External Integrations
- **Stock Prices**: Alpha Vantage API (requires API key in settings)
- **Crypto Prices**: CoinGecko API (free, no key required)
- **Price Caching**: 60-second TTL to respect rate limits

### Project Structure
```
├── client/src/          # React frontend
│   ├── components/      # UI components (layout, dashboard, holdings)
│   ├── pages/           # Route pages
│   ├── hooks/           # Custom React hooks
│   └── lib/             # Utilities, store, query client
├── server/              # Express backend
│   ├── lib/             # Business logic (pricing, IRR calculations)
│   ├── routes.ts        # API route definitions
│   └── storage.ts       # Database access layer
├── shared/              # Shared TypeScript types and schema
└── migrations/          # Drizzle database migrations
```

### Design System
The app follows Apple Human Interface Guidelines combined with financial dashboard patterns. Typography uses SF Pro/Inter with monospace for financial figures. Color system uses CSS custom properties for consistent theming with positive/negative value indicators.

## External Dependencies

### APIs
- **Alpha Vantage**: Stock and ETF price data (API key stored in settings table)
- **CoinGecko**: Cryptocurrency prices (free tier, no authentication)

### Database
- **PostgreSQL**: Primary data store via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries with Zod validation integration

### Key npm Packages
- `drizzle-orm` / `drizzle-zod`: Database ORM with schema validation
- `@tanstack/react-query`: Server state management
- `zustand`: Client state management
- `recharts`: Chart visualizations
- `wouter`: Lightweight routing
- `zod`: Runtime validation
- Full shadcn/ui component suite (Radix UI primitives)