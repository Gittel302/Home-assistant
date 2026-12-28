# Wyze Bridge - built on your own Home Assistant machine from the source
# code in this repository. Nothing is downloaded from the original
# authors: no prebuilt images, no git clones.
#
# Only outside inputs: the official Go compiler image, the Home Assistant
# base image, Alpine packages, and Go modules (checked against go.sum).

ARG BUILD_FROM=ghcr.io/home-assistant/amd64-base:3.21

# ── Stage 1: go2rtc (streaming engine), from src/go2rtc ─────────────────────
FROM golang:1.27.5-alpine AS go2rtc-build
WORKDIR /src
COPY src/go2rtc/go.mod src/go2rtc/go.sum ./
RUN go mod download && go mod verify
COPY src/go2rtc/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/go2rtc .

# ── Stage 2: wyze-bridge and gwell-proxy, from src/bridge ───────────────────
FROM golang:1.27.5-alpine AS bridge-build
WORKDIR /src
COPY src/bridge/go.mod src/bridge/go.sum ./
RUN go mod download && go mod verify
COPY src/bridge/ ./
COPY --from=go2rtc-build /src/www/video-rtc.js ./internal/webui/static/video-rtc.js
ARG BUILD_VERSION=dev
RUN CGO_ENABLED=0 go build -trimpath \
      -ldflags="-s -w -X main.Version=${BUILD_VERSION}" \
      -o /out/wyze-bridge ./cmd/wyze-bridge \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" \
      -o /out/gwell-proxy ./cmd/gwell-proxy

# ── Stage 3: the app ────────────────────────────────────────────────────────
FROM ${BUILD_FROM}
RUN apk add --no-cache ca-certificates tzdata ffmpeg && \
    mkdir -p /config /media/wyze_bridge/snapshots /media/wyze_bridge/recordings
COPY --from=go2rtc-build /out/go2rtc /usr/local/bin/go2rtc
COPY --from=bridge-build /out/wyze-bridge /out/gwell-proxy /usr/local/bin/
COPY run.sh /
RUN chmod 755 /run.sh
CMD [ "/run.sh" ]
