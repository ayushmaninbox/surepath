#!/bin/zsh
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:$PATH"
URL=http://127.0.0.1:3177/
if curl -fsS $URL >/dev/null 2>&1; then
  open $URL
  exit
fi
pg_isready -q -h /tmp || { brew services start postgresql@16; sleep 4; }
[ -f .next/BUILD_ID ] || npm run build || exit 1
(until curl -fsS $URL >/dev/null 2>&1; do sleep 0.3; done; open $URL) &
npm start
