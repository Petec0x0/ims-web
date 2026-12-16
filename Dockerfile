# Stage 1: Build Backend
FROM node:22 AS backend-builder

WORKDIR /usr/src/app

COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ .

# Stage 2: Build Frontend
FROM node:22 AS frontend-builder

WORKDIR /usr/src/app

COPY client/package*.json ./
RUN npm ci
COPY client/ .
RUN npm run build

# Stage 3: Combine Backend and Frontend
FROM node:22-slim

WORKDIR /usr/src/app

# Copy built backend and frontend from previous stages
COPY --from=backend-builder /usr/src/app /usr/src/app/backend
COPY --from=frontend-builder /usr/src/app/build /usr/src/app/backend/client/build

WORKDIR /usr/src/app/backend
ENV NODE_ENV=production

# Expose ports
EXPOSE 5000

# Start the backend server
CMD ["npm", "start"]
