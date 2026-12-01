# Table buzzer (TanStack Start)

Guest page `/` and `/t/$id` = the buzzer. Host tablet `/host` = the host stand.
`node:sqlite` = the clipboard. SSE = the radio signal. Staff PIN = the key. Docker = the street address.

## Run
    npm install
    STAFF_PIN=1234 SESSION_SECRET=x npm run dev   # http://localhost:3000

## Production
    npm run build
    PORT=3100 DATA_DIR=./data STAFF_PIN=... SESSION_SECRET=... node .output/server/index.mjs

## Deploy (Dokploy)
Build with the Dockerfile. Mount a volume at `/data`. Set STAFF_PIN and SESSION_SECRET.
Run one instance only: live updates use an in-process event bus.
