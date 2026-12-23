@echo off
cd /d "%~dp0"
echo Starting Jyotish: Keepers of the Nine Lights...
echo Keep this window open while you play.
start "" http://127.0.0.1:8137/
python -m http.server 8137 --bind 127.0.0.1 || npx --yes http-server -p 8137 -a 127.0.0.1
