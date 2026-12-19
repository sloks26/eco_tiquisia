#!/bin/bash
set -euo pipefail
SESSION_DIR="/root/eco_tiquisia/backend/.wwebjs_auth"
pkill -f "$SESSION_DIR" || true
rm -rf "$SESSION_DIR"
rm -rf /root/eco_tiquisia/backend/.wwebjs_cache
pm2 restart eco-tiquisia-8088
