#!/bin/bash
set -e

echo "=== Compilando Frontend ==="
cd /home/jose/eco_tiquisia/frontend
npm run build

echo "=== Compilando Backend ==="
cd /home/jose/eco_tiquisia/backend
npx tsc

echo "=== Sincronizando con el servidor remoto ==="
cd /home/jose/eco_tiquisia
rsync -avz --exclude="node_modules" --exclude=".git" --exclude=".env" --exclude="*.env" --exclude=".vercel" --exclude="private_uploads" --exclude="backend/private_uploads" --exclude="uploads/comprobante_*" --exclude=".wwebjs_auth" --exclude=".wwebjs_cache" ./ root@174.138.62.86:/root/eco_tiquisia/

echo "=== Reiniciando PM2 en el servidor ==="
ssh root@174.138.62.86 << 'EOF'
  cd /root/eco_tiquisia/backend
  npm install --production
  pm2 delete eco-tiquisia-8088 || true
  pm2 start dist/server.js --name "eco-tiquisia-8088"
  pm2 save
  pm2 list
EOF

echo "=== Despliegue completado ==="
