@echo off
start http://localhost:8080
python "%~dp0.internal\tools\server.py" %1
