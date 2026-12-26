---
title: Flowix
summary: 'A self-hosted video platform with background transcoding and a player that adapts to changing network speeds.'
---

When a video arrives, the Go upload service publishes an event to RabbitMQ. A Python worker runs FFmpeg, stores 360p, 720p and 1080p versions in MinIO and marks the video as ready.

To let the player change quality mid-stream, FFmpeg places keyframes at the same timestamps in each version. If the connection slows down, the player can pick up the next segment at a lower resolution without losing its place.

The server stores three MP4 files per video. nginx-vod packages them into two-second segments on demand, so the storage layer never has to manage thousands of tiny files per upload. In the browser, hls.js handles adaptive playback.
