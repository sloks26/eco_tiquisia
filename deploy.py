import pexpect
import sys

child = pexpect.spawn('ssh -o StrictHostKeyChecking=no jose@174.138.62.86 "ls -la"', encoding='utf-8')
child.expect('assword:')
child.sendline('melanie')
child.expect(pexpect.EOF)
print(child.before)
