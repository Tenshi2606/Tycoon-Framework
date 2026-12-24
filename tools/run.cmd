@echo off
rem Ejecuta una herramienta de esta carpeta con el Node que trae GDevelop: tools\run.cmd validate
setlocal
set ELECTRON_RUN_AS_NODE=1
if not defined GDEVELOP_EXE set "GDEVELOP_EXE=%ProgramFiles%\GDevelop\GDevelop.exe"
if "%~1"=="" (echo Uso: tools\run.cmd sync ^| validate ^| test ^| placeholders & exit /b 1)
"%GDEVELOP_EXE%" "%~dp0%~1.js" %2 %3
exit /b %errorlevel%
