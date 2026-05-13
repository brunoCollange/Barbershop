@echo off
title Armazem Barbearia
color 0A
cls

set "APP_DIR=C:\Users\bruno\OneDrive\Softwares_e_Projetos\barbershop"
set "PORT=3000"

echo.
echo  ==========================================
echo    ARMAZEM BARBEARIA  ^|  Iniciando...
echo  ==========================================
echo.

:: Verificar se o Node.js esta instalado
where node >nul 2>&1
if %errorlevel% neq 0 (
    color 0C
    echo  [ERRO] Node.js nao encontrado. Instale em https://nodejs.org
    pause
    exit /b 1
)

:: Entrar no diretorio do projeto
cd /d "%APP_DIR%"
if %errorlevel% neq 0 (
    color 0C
    echo  [ERRO] Diretorio nao encontrado: %APP_DIR%
    pause
    exit /b 1
)

:: Verificar se as dependencias estao instaladas
if not exist "node_modules\" (
    echo  [INFO] node_modules nao encontrado. Instalando dependencias...
    echo.
    npm install
    if %errorlevel% neq 0 (
        color 0C
        echo.
        echo  [ERRO] Falha ao instalar dependencias.
        pause
        exit /b 1
    )
    echo.
)

:: Verificar se a porta ja esta em uso
netstat -ano | find ":%PORT% " | find "LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo  [AVISO] Porta %PORT% ja esta em uso. O servidor pode ja estar rodando.
    echo.
    start "" "http://localhost:%PORT%"
    pause
    exit /b 0
)

:: Aguardar e abrir o navegador apos 2 segundos
echo  [INFO] Abrindo navegador em http://localhost:%PORT%...
ping -n 3 127.0.0.1 >nul
start "" "http://localhost:%PORT%"

echo.
echo  [INFO] Pressione Ctrl+C para encerrar o servidor.
echo.

:: Iniciar o servidor
node app.js

if %errorlevel% neq 0 (
    color 0C
    echo.
    echo  [ERRO] O servidor encerrou com falha (codigo %errorlevel%).
)

echo.
pause
