# K Mani Balan Portfolio - Windows Launcher (Docker with Local Node Fallback)
$ErrorActionPreference = "Stop"

Set-Location -Path $PSScriptRoot
$url = "http://localhost:3000"

$useDocker = $false
if (Get-Command docker -ErrorAction SilentlyContinue) {
    try {
        docker info *> $null
        if ($LASTEXITCODE -eq 0) {
            $useDocker = $true
        }
    } catch {
        $useDocker = $false
    }
}

if ($useDocker) {
    Write-Host "Docker is running. Building and starting containerized portfolio..." -ForegroundColor Cyan
    docker compose up -d --build

    Write-Host "Waiting for container at $url..." -ForegroundColor Cyan
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Milliseconds 500
        try {
            $client = New-Object System.Net.Sockets.TcpClient("127.0.0.1", 3000)
            $client.Close()
            break
        } catch {}
    }

    Write-Host "Opening $url in your browser..." -ForegroundColor Green
    Start-Process $url
    Write-Host "Container running. Stop anytime with: docker compose down" -ForegroundColor Yellow
    exit 0
}

Write-Host "Docker daemon not active. Starting local Vite server instead..." -ForegroundColor Yellow
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Please install Node.js LTS (https://nodejs.org/) or start Docker Desktop and re-run." -ForegroundColor Red
    exit 1
}

Write-Host "Installing dependencies..." -ForegroundColor Cyan
npm install --legacy-peer-deps --no-audit --no-fund
if ($LASTEXITCODE -ne 0) {
    Write-Host "npm install failed." -ForegroundColor Red
    exit 1
}

Start-Job -ScriptBlock {
    param($targetUrl)
    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Milliseconds 500
        try {
            $client = New-Object System.Net.Sockets.TcpClient("127.0.0.1", 3000)
            $client.Close()
            Start-Process $targetUrl
            break
        } catch {}
    }
} -ArgumentList $url | Out-Null

Write-Host "Starting Vite live server at $url (Press Ctrl+C to stop)..." -ForegroundColor Green
npm run dev
