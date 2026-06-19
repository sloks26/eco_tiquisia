import pexpect
import sys

child = pexpect.spawn('rsync -avz --exclude="node_modules" /home/jose/cozy_salon/ frontend/dist/ backend/public/ jose@174.138.62.86:/home/jose/cozy_salon/', timeout=120)
idx = child.expect(['assword:', pexpect.EOF, pexpect.TIMEOUT])
if idx == 0:
    child.sendline('melanie')
    child.expect(pexpect.EOF, timeout=120)
print(child.before.decode('utf-8'))
