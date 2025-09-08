# Fangenie Backend

A production-ready Node.js backend boilerplate with Express, MongoDB, and JWT authentication.

## Features

- Express.js for the web framework
- MongoDB with Mongoose for database
- JWT for authentication
- Bcrypt for password hashing
- Morgan for API logging
- Environment configuration with .env files
- Path aliases for cleaner imports
- Security middleware (Helmet, CORS)
- Error handling middleware

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or remote instance)
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd fangenie-be
```

2. Install dependencies:
```bash
npm install
```

3. Create environment files:
```bash
cp .env.example .env
cp .env.example .env.local
```

4. Update the environment variables in `.env` and `.env.local` files with your configuration.

## Development

Start the development server:
```bash
npm run dev
```

The server will start on `http://localhost:8000`

## Production

Start the production server:
```bash
npm start
```

## API Endpoints

### Health Check
- `GET /api/v1/health-check` - Check if the API is running

## Project Structure

```
src/
├── controllers/     # Route controllers
├── models/          # Database models
├── routes/          # API routes
│   └── api/
│       └── v1/     # API version 1 routes
└── services/        # Business logic
```

## Path Aliases

The project uses path aliases for cleaner imports:

- `@/*` - Points to `src/*`
- `@controllers/*` - Points to `src/controllers/*`
- `@models/*` - Points to `src/models/*`
- `@routes/*` - Points to `src/routes/*`
- `@services/*` - Points to `src/services/*`

## Security

- All passwords are hashed using bcrypt
- JWT tokens are used for authentication
- Helmet middleware is used for security headers
- CORS is configured for cross-origin requests

## License

ISC 