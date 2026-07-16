# Build Stage
FROM node:24-alpine3.24 AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Production Stage
FROM nginx:alpine
RUN apk --no-cache add tzdata
COPY --from=builder /app/dist /usr/share/nginx/html
# Ensure directory for shared volume data exists
RUN mkdir -p /usr/share/nginx/html/data
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
