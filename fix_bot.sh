#!/bin/bash
pkill -f chrome || true
pkill -f chromium || true
rm -rf /root/eco_tiquisia/backend/.wwebjs_auth
rm -rf /root/eco_tiquisia/backend/.wwebjs_cache
pm2 restart eco-tiquisia-8088
