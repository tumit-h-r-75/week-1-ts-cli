#!/usr/bin/env bash
# Runs the requests from my notes with curl against server.ts (start it first).
API=http://localhost:4310/api/data

echo '### 1. Allowed origin -> Access-Control-Allow-Origin is sent'
curl -s -i -H 'Origin: http://localhost:4311' $API | tr -d '\r' | grep -iE '^(HTTP|access-control|etag|cache-control)'

echo; echo '### 2. Other origin -> no Access-Control-Allow-Origin, so a browser would block reading it'
curl -s -i -H 'Origin: https://evil.example' $API | tr -d '\r' | grep -iE '^(HTTP|access-control)' || true

echo; echo '### 3. Preflight the browser sends before PUT with a custom header'
curl -s -i -X OPTIONS -H 'Origin: http://localhost:4311' \
  -H 'Access-Control-Request-Method: PUT' -H 'Access-Control-Request-Headers: x-demo' $API \
  | tr -d '\r' | grep -iE '^(HTTP|access-control)'

echo; echo '### 4. Ask again with the ETag -> 304 Not Modified, no body'
ETAG=$(curl -s -i $API | tr -d '\r' | grep -i '^etag:' | cut -d' ' -f2)
echo "ETag was $ETAG"
curl -s -i -H "If-None-Match: $ETAG" $API | tr -d '\r' | grep -iE '^(HTTP|etag|content-length)'

echo; echo '### 5. After a PUT the data changed, so the old ETag gives 200 again'
curl -s -X PUT -d 'new value' $API > /dev/null
curl -s -i -H "If-None-Match: $ETAG" $API | tr -d '\r' | grep -iE '^(HTTP|etag)'
