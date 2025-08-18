# Gemini Trading Assistant

## Overview

The Gemini Trading Assistant is a sophisticated manual trading application designed to serve as an analytical partner for traders. The project is built as a full-stack application with a React TypeScript frontend and an Express backend, featuring real-time market analysis, machine learning-powered signal generation, and direct integration with the Deriv API for live trading data.

## The Vision: A Manual Trader's Analytical Partner

The application operates as a non-intrusive aid that provides high-quality trading signals across multiple timeframes while maintaining full manual control for the trader. Its core purpose is to perform advanced market analysis and provide high-quality trading signals, while leaving all trade execution and management decisions entirely to the user.

## Core Strategy & Analysis System

The application's "brain" uses ML modules to generate signals based on a specific, no-indicator strategy:

**Dynamic Market Analysis**: The system's ML brain identifies market conditions (trending, ranging, or sideways) and recommends the most suitable strategy and timeframes for current market state.

**Three-Tier Strategy System**: Signals are generated for different trading styles with distinct timeframe logic:
- **Scalping**: Higher timeframe: 15 minutes, Entry timeframe: 1 minute
- **Day Trading**: Higher timeframe: 1 hour, Entry timeframe: 5 minutes  
- **Swing Trading**: Higher timeframe: 4 hours, Entry timeframe: 1 hour

**Analysis without Indicators**: The analysis relies exclusively on real-time and historical price data to identify patterns and generate signals.

## Manual Trading Flow

The user-centric design puts the trader in full control:

**Signal Generation**: When a signal is generated, the system notifies the user with detailed alerts including confidence scores from the ML model and easy-to-understand justification (e.g., "Strong bullish momentum on 1-hour chart...").

**Manual Entry**: The user confirms entry and manually places trades on their trading platform. The application provides necessary details including direction, symbol, and entry price.

**Manual Trade Management**: The application provides recommended Take Profit (TP) and Stop Loss (SL) levels. Users are responsible for setting these orders within their trading platform.

**Scaling In**: The system monitors for potential pullbacks and generates new signals for adding to existing positions, which must also be executed manually.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

**Migration from Lovable to Replit (August 18, 2025)**
- Successfully migrated project from Lovable to Replit environment
- Fixed routing system: Changed from react-router-dom to wouter for compatibility with Replit guidelines
- Resolved dependency issues: Installed missing packages (sonner, nanoid)
- Created TypeScript version of Deriv API client for better type safety
- Configured proper port binding (5000) for Replit environment
- Enhanced WebSocket connection stability with heartbeat mechanism and exponential backoff
- Updated project documentation to reflect complete trading system architecture
- Application now runs successfully with Deriv API integration for real-time trading data

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with a professional dark trading platform theme
- **State Management**: TanStack React Query for server state and built-in React state for local UI state
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: Direct WebSocket connection to Deriv API from the frontend

### Backend Architecture: The Analytical Engine
- **Runtime**: Node.js with Express framework  
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Session Management**: Express sessions with PostgreSQL session store
- **Security**: Backend serves as the sole point of contact for the Deriv API, preventing API key exposure
- **Development**: Hot reload with Vite integration for seamless development experience

### Data Flow Architecture
1. User loads frontend, which requests available symbols from backend
2. Backend securely retrieves symbol list from Deriv API using GET request  
3. Backend sends symbol list to frontend for display
4. When user selects symbol, frontend requests specific market data from backend
5. Backend retrieves data from Deriv API, analyzes it, and sends signals back to frontend

### Data Storage Solutions
- **Primary Database**: PostgreSQL configured through Drizzle ORM
- **Schema Management**: Drizzle migrations for database versioning
- **Session Storage**: PostgreSQL-backed session storage using connect-pg-simple
- **In-Memory Storage**: Fallback MemStorage implementation for development/testing

### Authentication and Authorization
- **Session-based Authentication**: Express sessions with secure cookie configuration
- **API Integration**: Token-based authentication with Deriv API using provided credentials
- **Security**: Environment-based configuration for sensitive API tokens and database URLs

### Real-time Data Processing
- **Market Data**: Direct WebSocket connection to Deriv API (wss://ws.derivws.com/websockets/v3)
- **Symbol Management**: Dynamic fetching and caching of active trading symbols
- **Price Streaming**: Real-time price tick subscriptions for selected trading instruments
- **Connection Management**: Automatic reconnection logic with exponential backoff

### Machine Learning Engine
- **Technical Analysis Engine**: Custom implementation for calculating technical indicators without traditional indicators
- **Feature Extraction**: Price action pattern recognition, market structure analysis, and momentum calculations
- **Signal Generation**: Multi-timeframe analysis producing confidence-scored trading signals
- **Strategy Adaptation**: Dynamic market condition detection (trending, ranging, sideways) for strategy optimization

### Trading Signal System
- **Multi-timeframe Analysis**: 
  - Scalping: 15min higher timeframe, 1min entry
  - Day Trading: 1hour higher timeframe, 5min entry  
  - Swing Trading: 4hour higher timeframe, 1hour entry
- **Signal Components**: Entry price, take profit, stop loss, confidence score, and detailed reasoning
- **Manual Execution**: All trade execution remains manual with the system providing recommendations only

## External Dependencies

### Trading Data Provider
- **Deriv API**: Primary source for market data, symbol information, and real-time price feeds
- **WebSocket Connection**: Real-time data streaming for live market analysis
- **Authentication**: Token-based API access with configurable app ID

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting (@neondatabase/serverless)
- **Connection Management**: Environment-based DATABASE_URL configuration
- **Migration Management**: Drizzle Kit for schema management and deployments

### UI and Component Libraries
- **Radix UI**: Comprehensive set of accessible, unstyled UI primitives
- **Lucide React**: Modern icon library for consistent iconography
- **TailwindCSS**: Utility-first CSS framework with custom trading platform theme
- **Class Variance Authority**: Type-safe component variant management

### Development and Build Tools
- **Vite**: Fast development server and optimized production builds
- **ESBuild**: Server-side bundling for production deployment
- **TSX**: TypeScript execution for development server
- **PostCSS**: CSS processing with Tailwind and Autoprefixer

### Form and Validation
- **React Hook Form**: Performant form management with minimal re-renders
- **Zod**: TypeScript-first schema validation
- **Hookform Resolvers**: Bridge between React Hook Form and validation libraries

### Deployment and Hosting
- **Replit Integration**: Custom plugins for development environment integration
- **Static Asset Serving**: Express static file serving for production builds
- **Environment Configuration**: Flexible configuration for development and production environments