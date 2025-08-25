# Shopping List Application

## Overview

This is a full-stack shopping list management application built with React, Express, and PostgreSQL. Users can create, manage, and track multiple shopping lists with items that can be marked as completed. The application supports both authenticated users with persistent data storage and guest users with local storage functionality.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development
- **UI Components**: Shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation
- **Authentication**: Session-based authentication with protected routes

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Authentication**: Passport.js with local strategy and session management
- **Password Security**: Node.js crypto module with scrypt hashing
- **API Design**: RESTful endpoints with JSON responses
- **Error Handling**: Centralized error middleware with status codes

### Data Storage Solutions
- **Database**: PostgreSQL with Neon serverless driver
- **ORM**: Drizzle ORM with type-safe queries and migrations
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Local Storage**: Browser localStorage for guest user functionality
- **Schema**: Relational design with users, shopping lists, and list items tables

### Authentication and Authorization
- **Strategy**: Session-based authentication with secure password hashing
- **Session Management**: Express sessions stored in PostgreSQL
- **Route Protection**: Middleware-based authentication checks
- **Guest Mode**: Local storage fallback for unauthenticated users
- **Password Security**: Scrypt-based hashing with random salts

### Key Features
- **Multi-List Support**: Users can create and manage multiple shopping lists
- **Item Management**: Add, edit, delete, and mark items as completed
- **Progress Tracking**: Visual progress indicators showing completion status
- **Sorting Options**: Lists can be sorted by name or creation date
- **Responsive Design**: Mobile-friendly interface with touch interactions
- **Guest Mode**: Full functionality without registration using localStorage

## External Dependencies

### Database Services
- **Neon**: Serverless PostgreSQL database hosting
- **Drizzle Kit**: Database migration and schema management tools

### UI and Styling
- **Radix UI**: Headless component primitives for accessibility
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library for consistent iconography
- **Shadcn/ui**: Pre-built component library built on Radix UI

### Development Tools
- **Vite**: Fast development server and build tool
- **TypeScript**: Type safety and developer experience
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration

### Frontend Libraries
- **TanStack Query**: Server state management and caching
- **React Hook Form**: Form handling with validation
- **Zod**: Runtime type validation and schema definition
- **Wouter**: Lightweight routing solution
- **Date-fns**: Date utility functions

### Backend Libraries
- **Passport.js**: Authentication middleware
- **Express Session**: Session management
- **Connect PG Simple**: PostgreSQL session store
- **Drizzle ORM**: Type-safe database ORM
- **Drizzle Zod**: Integration between Drizzle and Zod schemas