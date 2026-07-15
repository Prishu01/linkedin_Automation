# Stage 1: Build React application
FROM node:20-alpine AS build

WORKDIR /app

# Copy package configurations and install
COPY package*.json ./
RUN npm ci

# Copy source and compile
COPY . .
RUN npm run build

# Stage 2: Serve compiled files using Nginx
FROM nginx:alpine

# Copy assets from Stage 1
COPY --from=build /app/dist /usr/share/nginx/html

# Expose port
EXPOSE 80

# Run nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
