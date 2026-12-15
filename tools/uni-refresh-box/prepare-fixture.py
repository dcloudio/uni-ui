"""Create an isolated official-CLI project; never changes production entries/SDK."""
from pathlib import Path
import argparse
import json
import subprocess
import tarfile

parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path)
parser.add_argument('--baseline', default='7f01007')
args = parser.parse_args()
repo = Path(__file__).resolve().parents[2]
args.output.mkdir(parents=True, exist_ok=False)
archive = args.output / 'baseline.tar'
archive.write_bytes(subprocess.check_output(['git', 'archive', args.baseline], cwd=repo))
project = args.output / 'fixture'
with tarfile.open(archive) as source:
    source.extractall(project)
plugins = Path('/Applications/HBuilderX-Dev.app/Contents/HBuilderX/plugins')
(project / 'node_modules').symlink_to(plugins / 'uniapp-cli-vite/node_modules', target_is_directory=True)
(project / 'vite.config.cjs').write_text("const uni=require('@dcloudio/vite-plugin-uni').default;module.exports={plugins:[uni()]};")
(project / 'App.uvue').write_text('<script setup lang="ts">\nonLaunch(()=>{})\n</script>\n<style>\n@import "./uni-spec.css";\n@import "./common/uni.css";\n</style>\n')
(project / 'pages/probe').mkdir(parents=True, exist_ok=True)
(project / 'pages/probe/refresh.uvue').write_bytes((Path(__file__).parent / 'fixtures/capability.uvue').read_bytes())
(project / 'pages.json').write_text(json.dumps({'pages': [
    {'path': 'pages/probe/refresh', 'style': {'navigationStyle': 'custom'}},
    {'path': 'pages/uni-ui/refresh-box/refresh-box', 'style': {'navigationBarTitleText': 'RefreshBox'}}
], 'globalStyle': {'navigationStyle': 'custom'}}, ensure_ascii=False))
print(project)
