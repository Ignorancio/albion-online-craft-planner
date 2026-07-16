# Build stage
FROM golang:alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o albion-monitor .

# Final stage
FROM alpine:latest
RUN apk --no-cache add ca-certificates tzdata
WORKDIR /app
COPY --from=builder /app/albion-monitor .
# Create data directory for output files
RUN mkdir -p /app/data
ENV ALBION_OUTPUT_FILE=/app/data/precios_filtrados_albion.json
CMD ["./albion-monitor"]
