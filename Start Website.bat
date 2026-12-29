@echo off
cd /d "%~dp0"
start "" http://localhost:8080/index.html
php -S localhost:8080 -t public
