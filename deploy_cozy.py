import pexpect

SERVER = 'jose@174.138.62.86'
PASSWORD = 'melanie'

def run_ssh(cmd, use_sudo=False):
    if use_sudo:
        cmd = f'echo "{PASSWORD}" | sudo -S {cmd}'
    child = pexpect.spawn(
        f'ssh -o StrictHostKeyChecking=no {SERVER} "{cmd}"',
        encoding='utf-8', timeout=60
    )
    idx = child.expect(['assword:', pexpect.EOF, pexpect.TIMEOUT])
    if idx == 0:
        child.sendline(PASSWORD)
        child.expect(pexpect.EOF, timeout=60)
    print(child.before)

# ---- Paso 1: Averiguar rutas de Don Cornejo en el servidor ----
print("=== Buscando ruta de Don Cornejo ===")
run_ssh('pm2 show doncornejo-server 2>/dev/null | grep "script path" || find /home/jose -name "server.js" -not -path "*/node_modules/*" 2>/dev/null')

# ---- Paso 2: Detener PM2 de jose ----
print("\n=== Deteniendo PM2 de jose (doncornejo y cozy) ===")
run_ssh('pm2 delete doncornejo-server cozy-salon-8082 2>/dev/null; pm2 save --force')

# ---- Paso 3: Registrar Don Cornejo en PM2 root ----
print("\n=== Agregando Don Cornejo al PM2 root ===")
# Don Cornejo está en el servidor en /home/jose/web_Don_Cornejo o similar
run_ssh('echo "{PASSWORD}" | sudo -S pm2 start /home/jose/web_Don_Cornejo/backend/server.js --name "don-cornejo-8087" --cwd /home/jose/web_Don_Cornejo/backend 2>/dev/null || echo "PATH Don Cornejo no encontrado, revisar"'.replace('{PASSWORD}', PASSWORD), use_sudo=False)

# ---- Paso 4: Registrar Cozy Salon en PM2 root ----
print("\n=== Agregando Cozy Salon al PM2 root ===")
run_ssh(f'echo "{PASSWORD}" | sudo -S pm2 start /home/jose/cozy_salon/backend/server.js --name "cozy-salon-8082" --cwd /home/jose/cozy_salon/backend', use_sudo=False)

# ---- Paso 5: Guardar PM2 root ----
print("\n=== Guardando PM2 root ===")
run_ssh(f'echo "{PASSWORD}" | sudo -S pm2 save', use_sudo=False)

# ---- Paso 6: Ver lista final ----
print("\n=== Lista PM2 final ===")
run_ssh(f'echo "{PASSWORD}" | sudo -S pm2 list', use_sudo=False)
