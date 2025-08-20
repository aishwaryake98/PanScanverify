# AI-Powered KYC Verification System

## Overview

This is a comprehensive Know Your Customer (KYC) verification system that leverages AI technology to automate the document verification process. The application allows users to upload PAN cards and selfies, then uses advanced AI models to extract information, perform face verification, and detect potential fraud. Built with a modern React frontend and Express.js backend, it provides real-time processing status updates and comprehensive verification results through an intuitive dashboard interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development practices
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, accessible UI components
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework using ES modules
- **Language**: TypeScript for both client and server code
- **File Upload**: Multer middleware for handling multipart/form-data file uploads with validation
- **Storage Strategy**: In-memory storage implementation with interface for future database integration
- **API Design**: RESTful endpoints with proper error handling and logging middleware

### Data Layer
- **Database Schema**: Defined with Drizzle ORM using PostgreSQL dialect
- **Schema Management**: Centralized schema definitions in shared directory for type consistency
- **Migration Strategy**: Drizzle Kit for database migrations and schema evolution
- **Current Implementation**: Memory-based storage with database-ready interfaces

### AI Integration
- **Primary AI Service**: Google's Gemini AI for OCR and image analysis
- **OCR Capabilities**: Text extraction from PAN card documents including name, PAN number, DOB, and father's name
- **Face Verification**: Comparison between uploaded selfie and PAN card photo
- **Fraud Detection**: Document quality assessment and tampering detection
- **Confidence Scoring**: Multi-level confidence metrics for extracted data and verification results
- **Fallback Support**: OpenAI GPT-4o service available as alternative when needed

### File Management
- **Upload Handling**: Local file storage with configurable size limits (5MB default)
- **File Types**: Restricted to JPEG and PNG images for security
- **Path Management**: Organized upload directory structure with unique file naming

### Development Workflow
- **Code Organization**: Monorepo structure with shared types and schemas
- **Path Aliases**: Configured TypeScript path mapping for clean imports
- **Development Server**: Vite dev server with hot module replacement
- **Production Build**: Optimized builds with code splitting and asset optimization

## External Dependencies

### Core AI Services
- **Google Gemini AI**: Primary AI engine for OCR processing, face verification, and document analysis
- **API Integration**: Direct integration with Google GenAI SDK
- **Alternative AI**: OpenAI GPT-4o service configured as backup option

### Database Infrastructure
- **PostgreSQL**: Production database using Neon Database serverless platform
- **Connection Management**: Pool-based connections with environment-based configuration
- **Session Storage**: PostgreSQL-backed session storage with connect-pg-simple

### UI Component System
- **Radix UI Primitives**: Accessible, unstyled UI components for complex interactions
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **shadcn/ui**: Pre-built component library built on Radix and Tailwind

### Development Tools
- **Replit Integration**: Custom Vite plugins for Replit-specific development features
- **Error Handling**: Runtime error overlay for development debugging
- **Code Quality**: TypeScript strict mode with comprehensive type checking

### Runtime Dependencies
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **HTTP Client**: Fetch-based API client with error handling and credentials support
- **File Processing**: Multer for secure file upload processing
- **Date Utilities**: date-fns for date manipulation and formatting