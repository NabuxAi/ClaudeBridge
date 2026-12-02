from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import shutil
root = Path(__file__).resolve().parents[1]
src = root / 'wordpress-directory' / 'agentra'
out = root / 'dist' / 'agentra'
out.mkdir(parents=True, exist_ok=True)
for name in ('agentra.php', 'readme.txt'):
    shutil.copyfile(src / name, out / name)
with ZipFile(root / 'dist' / 'agentra.zip', 'w', ZIP_DEFLATED) as archive:
    for name in ('agentra.php', 'readme.txt'):
        archive.write(out / name, 'agentra/' + name)
print('Built dist/agentra.zip')
