import pexpect

SERVER = "jose@174.138.62.86"
PASSWORD = "melanie"
REMOTE_PATH = "/home/jose/cozy_salon"

def run_cmd(cmd):
    child = pexpect.spawn(cmd, encoding="utf-8", timeout=60)
    idx = child.expect(["assword:", pexpect.EOF, pexpect.TIMEOUT])
    if idx == 0:
        child.sendline(PASSWORD)
        child.expect(pexpect.EOF, timeout=60)
    print(child.before)

run_cmd(f"ssh -o StrictHostKeyChecking=no {SERVER} 'echo \"{PASSWORD}\" | sudo -S ufw allow 8089/tcp'")
run_cmd(f"ssh -o StrictHostKeyChecking=no {SERVER} 'echo \"{PASSWORD}\" | sudo -S pm2 delete cozy-salon-8082'")
run_cmd(f"ssh -o StrictHostKeyChecking=no {SERVER} 'echo \"{PASSWORD}\" | sudo -S pm2 start {REMOTE_PATH}/backend/server.js --name cozy-salon-8089 --cwd {REMOTE_PATH}/backend'")
run_cmd(f"ssh -o StrictHostKeyChecking=no {SERVER} 'echo \"{PASSWORD}\" | sudo -S pm2 save'")
run_cmd(f"ssh -o StrictHostKeyChecking=no {SERVER} 'echo \"{PASSWORD}\" | sudo -S pm2 list'")
