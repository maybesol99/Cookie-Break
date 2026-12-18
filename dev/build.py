"""The frontend is shipped prebundled; verify it without regenerating older code."""
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[1]
assert '2.1.1-password-free-audio' in (root/'public/index.html').read_text()
subprocess.run(['node','--test',*[str(x) for x in sorted((root/'tests').glob('*.test.mjs'))]],check=True,cwd=root)
print('Prebundled application verified. No source files were replaced.')
