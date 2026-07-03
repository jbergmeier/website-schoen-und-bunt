#!/bin/sh
set -eu

cat > /usr/share/nginx/html/config.js <<EOF
window.SB_GOOGLE_CONFIG = {
  apiKey: "${GOOGLE_MAPS_API_KEY:-}",
  placeId: "ChIJe3tm40hxuUcRA4V5fZaz4Uk",
  placeQuery: "Schön & Bunt, Christinenweg 25, 59069 Hamm",
  analyticsId: "${GOOGLE_ANALYTICS_ID:-}"
};
EOF
