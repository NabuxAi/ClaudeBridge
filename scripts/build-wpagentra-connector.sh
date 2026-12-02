#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${WPAGENTRA_PUBLIC_URL:?Set the final HTTPS WPAgentra domain first}"
case "$WPAGENTRA_PUBLIC_URL" in https://*) ;; *) echo 'HTTPS required' >&2; exit 1;; esac
export WPAGENTRA_PUBLIC_URL="${WPAGENTRA_PUBLIC_URL%/}"
python3 - "$ROOT" <<'PY'
from pathlib import Path
import json,re,sys,os,shutil,zipfile
root=Path(sys.argv[1]); panel=os.environ['WPAGENTRA_PUBLIC_URL']
assert re.fullmatch(r'https://[a-zA-Z0-9.-]+(?::[0-9]+)?',panel),'Expected a public HTTPS origin without a path'
slug='wpagentra-connector'; out=root/'dist'/slug
if out.exists():shutil.rmtree(out)
out.mkdir(parents=True)
s=(root/'wp-agentra.php').read_text()
s=s.replace('Plugin Name: WP Agentra','Plugin Name: WPAgentra Connector',1)
s=re.sub(r'(?m)^ \* Author: .*$', ' * Author: WPAgentra',s,count=1)
s=s.replace("'WP Agentra'", "'WPAgentra Connector'")
s=s.replace("'enabled' => false, 'server_url' => ''", "'enabled' => false, 'server_url' => '"+panel+"/api'")
s=s.replace('https://api.digiwp.com/v1',panel+'/api').replace('https://ai.digiwp.com',panel)
s=s.replace('DigiWp Ai Bridge','WPAgentra Connector').replace('DigiWP Ai Bridge','WPAgentra Connector').replace('DigiWP','WPAgentra')
# Preserve the existing authentication protocol: HMAC header names are part of the contract.
s=s.replace('X-WPAgentra-', 'X-DigiWP-')
assert 'X-DigiWP-Signature' in s and 'X-DigiWP-Timestamp' in s
(out/(slug+'.php')).write_text(s)
(out/'readme.txt').write_text('=== WPAgentra Connector ===\nConnect WordPress to your WPAgentra account.\nInstall and activate the plugin, then open Tools > WPAgentra Connector > Hub Connector Mode.\nThe connection only accepts signed requests from your configured server.\nThe plugin is preconfigured for '+panel+'/api.\n')
zip_path=root/'hub/public'/(slug+'.zip')
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED) as z:
 for p in out.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(out.parent))
m=re.search(r"CB_VERSION', '([0-9.]+)'",s)
assert m,'Plugin version missing'
(root/os.environ.get('WPAGENTRA_MANIFEST_PATH','dist/wpagentra-plugin-manifest.json')).write_text(json.dumps({'name':'WPAgentra Connector','slug':slug,'version':m.group(1),'download_url':panel+'/'+slug+'.zip','homepage':panel,'tested':'6.7'},indent=2)+'\n')
print('Prepared',zip_path,'for',panel,'version',m.group(1))
PY
php -l "$ROOT/dist/wpagentra-connector/wpagentra-connector.php"
